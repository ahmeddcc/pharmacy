import Papa from 'papaparse';
import * as aq from 'arquero';
import * as XLSX from 'xlsx';

const { op } = aq;

export const parseCSV = (file) => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          reject(new Error('CSV parsing failed: ' + results.errors[0].message));
        } else {
          resolve(results.data);
        }
      },
      error: (error) => reject(error)
    });
  });
};

export const parseExcel = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

        if (jsonData.length < 2) {
          resolve([]);
          return;
        }

        const headers = jsonData[0].map(h => String(h).trim());
        const rows = jsonData.slice(1).map(row => {
          const obj = {};
          headers.forEach((header, index) => {
            obj[header] = row[index] !== undefined ? row[index] : '';
          });
          return obj;
        });

        resolve(rows);
      } catch (err) {
        reject(new Error('Excel parsing failed: ' + err.message));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read Excel file'));
    reader.readAsArrayBuffer(file);
  });
};

export const cleanData = (rawData) => {
  const initialCount = rawData.length;

  if (initialCount === 0) {
    return {
      table: aq.table([]),
      qualityReport: { initialRows: 0, duplicatesRemoved: 0, cleanRows: 0 }
    };
  }

  const normalized = rawData.map(row => ({
    Date: String(row['Date'] || row['date'] || '').trim(),
    DrugName: String(row['Drug Name'] || row['DrugName'] || row['drug_name'] || row['drug name'] || '').trim(),
    Quantity: parseFloat(row['Quantity'] || row['quantity']) || 0,
    CostPrice: parseFloat(row['Cost Price'] || row['CostPrice'] || row['cost_price'] || row['cost price']) || 0,
    SellPrice: parseFloat(row['Sell Price'] || row['SellPrice'] || row['sell_price'] || row['sell price']) || 0,
  }));

  let table = aq.table(normalized);

  table = table.filter(d => d.DrugName !== '');

  const beforeDedupe = table.numRows();
  table = table.dedupe('Date', 'DrugName', 'Quantity', 'CostPrice', 'SellPrice');
  const afterDedupe = table.numRows();
  const duplicatesRemoved = beforeDedupe - afterDedupe;

  table = table.derive({
    Revenue: d => d.Quantity * d.SellPrice,
    Cost: d => d.Quantity * d.CostPrice,
    Profit: d => d.Quantity * (d.SellPrice - d.CostPrice),
  });

  return {
    table,
    qualityReport: {
      initialRows: initialCount,
      duplicatesRemoved,
      cleanRows: afterDedupe
    }
  };
};

export const computeMetrics = (table) => {
  if (table.numRows() === 0) {
    return { totalRevenue: 0, totalProfit: 0, totalMargin: 0 };
  }

  const result = table.rollup({
    totalRevenue: d => op.sum(d.Revenue),
    totalProfit: d => op.sum(d.Profit),
  }).objects()[0];

  const totalRevenue = result.totalRevenue || 0;
  const totalProfit = result.totalProfit || 0;
  const totalMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  return {
    totalRevenue,
    totalProfit,
    totalMargin: parseFloat(totalMargin.toFixed(2))
  };
};

export const getTopDrugs = (table, limit = 5) => {
  if (table.numRows() === 0) return [];

  return table.groupby('DrugName')
    .rollup({ totalQty: d => op.sum(d.Quantity) })
    .orderby(aq.desc('totalQty'))
    .slice(0, limit)
    .objects();
};

export const getDeadStock = (table, threshold = 10) => {
  if (table.numRows() === 0) return [];

  return table.groupby('DrugName')
    .rollup({ totalQty: d => op.sum(d.Quantity) })
    .filter(d => d.totalQty < threshold)
    .orderby('totalQty')
    .objects();
};