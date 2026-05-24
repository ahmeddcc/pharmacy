import React, { useCallback, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Upload, FileText, AlertCircle, X, Loader2 } from 'lucide-react';

export const UploadZone: React.FC = () => {
  const { setFile, isProcessing, progress, globalError, setGlobalError, setProcessing, workerRef, setWorkerRef, setHeaders, setMappedColumns, setData, setValidationReport, setMetrics, setTopDrugs, setDeadStock } = useAppStore();
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const startWorker = (file: File) => {
    // 50MB file size limit
    if (file.size > 50 * 1024 * 1024) {
      setGlobalError('File is too large. Maximum size is 50MB.');
      return;
    }
    
    // Clear previous state
    setHeaders([]);
    setMappedColumns({});
    setData([]);
    setValidationReport(null);
    setMetrics(null);
    setTopDrugs([]);
    setDeadStock([]);
    setGlobalError(null);
    setFile(file);
    setProcessing(true, 0);

    // Terminate existing worker if any
    if (workerRef) {
      workerRef.terminate();
    }

    // Initialize new worker
    const worker = new Worker(new URL('../workers/dataProcessor.worker.ts', import.meta.url), {
      type: 'module'
    });
    setWorkerRef(worker);

    worker.onmessage = (e) => {
      const response = e.data;
      if (response.type === 'PROGRESS') {
        setProcessing(true, response.progress);
      } else if (response.type === 'HEADERS_DETECTED') {
        setHeaders(response.headers);
        setProcessing(false, 100);
        // We do not set mappedColumns here automatically if we want the user to confirm,
        // but if autoMapping is fully complete, we could skip the UI. Let's force UI mapping confirmation for safety,
        // or set it if complete. For now, the user requested Column Mapping UI.
        // We can pre-fill it via local state in ColumnMapper.
      } else if (response.type === 'SUCCESS') {
        setData(response.data);
        setValidationReport(response.validationReport);
        setMetrics(response.metrics);
        setTopDrugs(response.topDrugs);
        setDeadStock(response.deadStock);
        setProcessing(false, 100);
      } else if (response.type === 'ERROR') {
        setGlobalError(response.error);
        setProcessing(false, 0);
      }
    };

    worker.onerror = (err) => {
      setGlobalError('A critical error occurred while processing the file.');
      setProcessing(false, 0);
      console.error(err);
    };

    worker.postMessage({ type: 'PARSE_FILE', file });
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      startWorker(e.dataTransfer.files[0]);
    }
  }, [workerRef]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      startWorker(e.target.files[0]);
    }
  }, [workerRef]);

  const handleCancel = () => {
    if (workerRef) {
      workerRef.postMessage({ type: 'CANCEL' });
      workerRef.terminate();
      setWorkerRef(null);
    }
    setProcessing(false, 0);
    setGlobalError('Processing cancelled by user.');
  };

  return (
    <div className="w-full max-w-2xl mx-auto mb-8 animate-in fade-in slide-in-from-top-4">
      <div
        className={`relative border-2 border-dashed rounded-xl p-10 text-center transition-all duration-300 ${
          dragActive
            ? 'border-blue-500 bg-blue-50 shadow-lg'
            : isProcessing
            ? 'border-blue-300 bg-blue-50/50'
            : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          id="file-upload"
          className="hidden"
          accept=".csv,.xlsx,.xls"
          onChange={handleChange}
          disabled={isProcessing}
        />
        <label
          htmlFor={isProcessing ? undefined : "file-upload"}
          className={`flex flex-col items-center gap-3 ${isProcessing ? 'cursor-default' : 'cursor-pointer'}`}
        >
          <div className={`p-4 rounded-full transition-colors ${dragActive || isProcessing ? 'bg-blue-100' : 'bg-slate-100'}`}>
            {isProcessing ? (
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            ) : (
              <Upload className={`w-8 h-8 ${dragActive ? 'text-blue-600' : 'text-slate-500'}`} />
            )}
          </div>
          
          <div className="space-y-1 w-full max-w-md mx-auto">
            {isProcessing ? (
              <div className="space-y-3">
                <p className="text-lg font-semibold text-slate-800">Processing file...</p>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${progress}%` }} 
                  />
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-blue-600 font-medium">{progress}%</span>
                  <button 
                    onClick={(e) => { e.preventDefault(); handleCancel(); }}
                    className="flex items-center gap-1 text-slate-500 hover:text-red-600 transition-colors"
                  >
                    <X className="w-4 h-4" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-lg font-semibold text-slate-800">
                  Drop your pharmacy sales file here
                </p>
                <p className="text-sm text-slate-500">
                  or click to browse CSV / Excel files (Max 50MB)
                </p>
                <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mt-2">
                  <FileText className="w-4 h-4" />
                  <span>Supports any column names. We'll map them together.</span>
                </div>
              </>
            )}
          </div>
        </label>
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
