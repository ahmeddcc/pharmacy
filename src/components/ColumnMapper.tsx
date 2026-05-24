import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  REQUIRED_COLUMNS,
  RequiredColumn,
  detectColumns,
  isMappingComplete,
} from '../lib/columnDetector';
import { Storage } from '../lib/storage';
import { Check, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';

const COLUMN_LABELS: Record<RequiredColumn, string> = {
  DrugName: 'Drug / Product Name',
  Quantity: 'Quantity Sold',
  CostPrice: 'Cost Price',
  SellPrice: 'Sell Price',
  Date: 'Date',
};

export const ColumnMapper: React.FC = () => {
  const {
    headers,
    file,
    isProcessing,
    setProcessing,
    setWorkerRef,
    workerRef,
    setHeaders,
    setData,
    setValidationReport,
    setMetrics,
    setTopDrugs,
    setDeadStock,
    globalError,
    setGlobalError,
    setMappedColumns,
  } = useAppStore();

  const [localMapping, setLocalMapping] = useState<Partial<Record<RequiredColumn, string>>>({});

  // On first render, try auto-detection, then overlay any saved mapping
  useEffect(() => {
    const auto = detectColumns(headers);
    const saved = Storage.getItem<Partial<Record<RequiredColumn, string>>>(
      'lastColumnMapping',
      {}
    );

    const merged: Partial<Record<RequiredColumn, string>> = {};
    REQUIRED_COLUMNS.forEach((col) => {
      // Prefer auto-detected value; fall back to saved only if the header still exists
      if (auto[col]) {
        merged[col] = auto[col]!;
      } else if (saved[col] && headers.includes(saved[col]!)) {
        merged[col] = saved[col];
      }
    });
    setLocalMapping(merged);
  }, [headers]);

  const handleSelect = (col: RequiredColumn, value: string) => {
    setLocalMapping((prev) => ({ ...prev, [col]: value }));
  };

  const handleConfirm = () => {
    if (!isMappingComplete(localMapping as Record<RequiredColumn, string | null>)) return;
    if (!file) return;

    const confirmedMapping = localMapping as Record<RequiredColumn, string>;
    setMappedColumns(confirmedMapping);
    Storage.setItem('lastColumnMapping', confirmedMapping);

    // Terminate stale worker if any
    if (workerRef) workerRef.terminate();

    setProcessing(true, 10);
    setGlobalError(null);

    const worker = new Worker(
      new URL('../workers/dataProcessor.worker.ts', import.meta.url),
      { type: 'module' }
    );
    setWorkerRef(worker);

    worker.onmessage = (e) => {
      const response = e.data;
      if (response.type === 'PROGRESS') {
        setProcessing(true, response.progress);
      } else if (response.type === 'SUCCESS') {
        setData(response.data);
        setValidationReport(response.validationReport);
        setMetrics(response.metrics);
        setTopDrugs(response.topDrugs);
        setDeadStock(response.deadStock);
        setProcessing(false, 100);
        setHeaders([]); // clear mapping screen
      } else if (response.type === 'ERROR') {
        setGlobalError(response.error);
        setProcessing(false, 0);
      }
    };

    worker.onerror = (err) => {
      setGlobalError('A critical error occurred during processing.');
      setProcessing(false, 0);
      console.error(err);
    };

    worker.postMessage({ type: 'PARSE_FILE', file, mapping: confirmedMapping });
  };

  const complete = isMappingComplete(localMapping as Record<RequiredColumn, string | null>);

  return (
    <div className="w-full max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg">
            <AlertCircle className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">Map Your Columns</h3>
            <p className="text-xs text-slate-500">
              Match your file's columns to the required fields below.
            </p>
          </div>
        </div>

        {/* Preview of detected headers */}
        <div className="px-6 pt-4 pb-2">
          <p className="text-xs font-medium text-slate-500 mb-2">
            Detected columns in file ({headers.length}):
          </p>
          <div className="flex flex-wrap gap-2">
            {headers.map((h) => (
              <span
                key={h}
                className="inline-block px-2.5 py-1 bg-blue-50 border border-blue-100 text-blue-700 rounded-md text-xs font-medium"
              >
                {h}
              </span>
            ))}
          </div>
        </div>

        {/* Mapping rows */}
        <div className="p-6 space-y-3">
          {REQUIRED_COLUMNS.map((col) => {
            const selected = localMapping[col] || '';
            const isAutoDetected = !!selected;
            return (
              <div
                key={col}
                className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                  selected
                    ? 'bg-green-50 border-green-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-col">
                  <span className="font-medium text-slate-700 text-sm">
                    {COLUMN_LABELS[col]}
                  </span>
                  {isAutoDetected && (
                    <span className="text-[10px] text-green-600 font-medium mt-0.5">
                      Auto-detected
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 w-1/2">
                  <select
                    value={selected}
                    onChange={(e) => handleSelect(col, e.target.value)}
                    className="flex-1 text-sm p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                  >
                    <option value="" disabled>
                      -- Select Column --
                    </option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  {selected && <Check className="w-4 h-4 text-green-500 flex-shrink-0" />}
                </div>
              </div>
            );
          })}

          <div className="pt-4 flex justify-end">
            <button
              onClick={handleConfirm}
              disabled={!complete || isProcessing}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm ${
                complete && !isProcessing
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing…
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Confirm & Analyze
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      {globalError && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-700 animate-in fade-in">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-medium">{globalError}</span>
        </div>
      )}
    </div>
  );
};
