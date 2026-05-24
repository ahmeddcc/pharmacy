import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { validateRow, ValidationError } from '../lib/validation';
import { detectColumns, RequiredColumn } from '../lib/columnDetector';

export type WorkerMessage = 
  | { type: 'PARSE_FILE'; file: File; mapping?: Record<RequiredColumn, string> }
  | { type: 'CANCEL' };

export type WorkerResponse = 
  | { type: 'PROGRESS'; progress: number }
  | { type: 'HEADERS_DETECTED'; headers: string[]; autoMapping: Record<RequiredColumn, string | null> }
  | { type: 'SUCCESS'; data: any[]; validationReport: any; metrics: any; topDrugs: any[]; deadStock: any[] }
  | { type: 'ERROR'; error: string };

let isCancelled = false;

self.onmessage = async (e: MessageEvent<WorkerMessage>) => {
  const { type } = e.data;
  
  if (type === 'CANCEL') {
    isCancelled = true;
    return;
  }

  if (type === 'PARSE_FILE') {
    isCancelled = false;
    try {
      const { file, mapping } = e.data;
      self.postMessage({ type: 'PROGRESS', progress: 10 } as WorkerResponse);

      let rawData: any[] = [];
      let headers: string[] = [];

      // 1. Parsing Phase
      if (file.name.endsWith('.csv')) {
        const text = await file.text();
        if (isCancelled) return;
        const result = Papa.parse(text, { header: true, skipEmptyLines: true });
        if (result.errors.length > 0 && result.data.length === 0) {
          throw new Error('CSV parsing failed: ' + result.errors[0].message);
        }
        rawData = result.data;
        headers = result.meta.fields || [];
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const arrayBuffer = await file.arrayBuffer();
        if (isCancelled) return;
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
        
        if (jsonData.length > 0) {
          headers = jsonData[0].map(h => String(h).trim());
          rawData = jsonData.slice(1).map(row => {
            const obj: any = {};
            headers.forEach((header, index) => {
              obj[header] = row[index] !== undefined ? row[index] : '';
            });
            return obj;
          });
        }
      } else {
        throw new Error('Unsupported file format. Please upload CSV or Excel.');
      }

      if (isCancelled) return;
      self.postMessage({ type: 'PROGRESS', progress: 40 } as WorkerResponse);

      // 2. Detection Phase (If no mapping provided)
      if (!mapping) {
        const autoMapping = detectColumns(headers);
        self.postMessage({ 
          type: 'HEADERS_DETECTED', 
          headers, 
          autoMapping 
        } as WorkerResponse);
        return; // Pause processing until user confirms mapping
      }

      // 3. Validation & Cleaning Phase
      const cleanData: any[] = [];
      const errors: ValidationError[] = [];
      let initialCount = rawData.length;

      rawData.forEach((row, index) => {
        const result = validateRow(row, index + 2, mapping); // +2 for 1-based index and header row
        if (result.isValid && result.cleanData) {
          cleanData.push(result.cleanData);
        } else {
          errors.push(...result.errors);
        }
      });

      if (isCancelled) return;
      self.postMessage({ type: 'PROGRESS', progress: 70 } as WorkerResponse);

      // 4. Analytics Phase (Native JS to avoid AST parsing issues)
      const beforeDedupe = cleanData.length;
      
      const seen = new Set();
      const dedupedData: any[] = [];
      for (const row of cleanData) {
        const key = `${row.Date}|${row.DrugName}|${row.Quantity}|${row.CostPrice}|${row.SellPrice}`;
        if (!seen.has(key)) {
          seen.add(key);
          dedupedData.push(row);
        }
      }
      
      const afterDedupe = dedupedData.length;
      const duplicatesRemoved = beforeDedupe - afterDedupe;

      let totalRevenue = 0;
      let totalProfit = 0;
      const drugStats: Record<string, number> = {};

      dedupedData.forEach(d => {
        d.Revenue = d.Quantity * d.SellPrice;
        d.Cost = d.Quantity * d.CostPrice;
        d.Profit = d.Quantity * (d.SellPrice - d.CostPrice);
        
        totalRevenue += d.Revenue;
        totalProfit += d.Profit;

        drugStats[d.DrugName] = (drugStats[d.DrugName] || 0) + d.Quantity;
      });

      const totalMargin = totalRevenue > 0 ? parseFloat(((totalProfit / totalRevenue) * 100).toFixed(2)) : 0;

      const allDrugs = Object.entries(drugStats).map(([DrugName, totalQty]) => ({ DrugName, totalQty }));
      allDrugs.sort((a, b) => b.totalQty - a.totalQty);
      
      const topDrugs = allDrugs.slice(0, 5);
      const deadStock = [...allDrugs].sort((a, b) => a.totalQty - b.totalQty);

      if (isCancelled) return;
      self.postMessage({ type: 'PROGRESS', progress: 100 } as WorkerResponse);

      self.postMessage({
        type: 'SUCCESS',
        data: dedupedData,
        validationReport: {
          initialRows: initialCount,
          duplicatesRemoved,
          cleanRows: afterDedupe,
          invalidRows: initialCount - cleanData.length,
          errors
        },
        metrics: { totalRevenue, totalProfit, totalMargin },
        topDrugs,
        deadStock
      } as WorkerResponse);
      
    } catch (error) {
      self.postMessage({ 
        type: 'ERROR', 
        error: error instanceof Error ? error.message : 'Unknown worker error' 
      } as WorkerResponse);
    }
  }
};
