import React from 'react';
import { UploadZone } from './components/UploadZone';
import { ColumnMapper } from './components/ColumnMapper';
import { ValidationReport } from './components/ValidationReport';
import Dashboard from './components/Dashboard'; // Will update later
import { Pill } from 'lucide-react';
import { useAppStore } from './store/useAppStore';

function App() {
  const { file, headers, mappedColumns, data } = useAppStore();

  // Determine which step we are on
  const hasFile = !!file;
  const hasHeaders = headers.length > 0;
  // If we have headers but haven't got data yet, we might need mapping
  const needsMapping = hasFile && hasHeaders && data.length === 0;
  const hasData = data.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <header className="bg-slate-900 text-white shadow-lg sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-5 flex items-center gap-3">
          <div className="p-2 bg-blue-800 rounded-lg shadow-sm">
            <Pill className="w-6 h-6 text-blue-100" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Noor Pharmacy Sales Analyzer</h1>
            <p className="text-xs text-slate-400 font-medium">Enterprise Analytics • Zero Data Transfer</p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {!hasData && !needsMapping && <UploadZone />}
        
        {needsMapping && <ColumnMapper />}
        
        {hasData && (
          <div className="space-y-8">
             {/* Only show Upload Zone again if they want to upload a new file, 
                 but we can put a small "Upload new file" button in Dashboard or keep UploadZone at top.
                 For now, let's keep UploadZone visible at top when data exists so they can upload another. */}
             <div className="flex justify-end">
               <button 
                 onClick={() => useAppStore.getState().reset()}
                 className="text-sm text-blue-600 font-semibold hover:text-blue-800 transition-colors bg-blue-50 px-4 py-2 rounded-lg"
               >
                 + Analyze Another File
               </button>
             </div>
             <ValidationReport />
             <Dashboard />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-sm text-slate-500 font-medium">
          <p>Noor Pharmacy Sales Analyzer — 100% Client-Side Processing. Fast, Secure, and Private.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
