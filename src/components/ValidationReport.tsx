import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { CheckCircle, AlertTriangle, Database, XCircle } from 'lucide-react';

export const ValidationReport: React.FC = () => {
  const { validationReport, data } = useAppStore();

  if (!validationReport) return null;

  const { initialRows, cleanRows, invalidRows, errors } = validationReport;

  // If no data and errors, it's a critical failure (e.g. all rows invalid)
  const isCritical = cleanRows === 0 && initialRows > 0;

  return (
    <div className="w-full max-w-4xl mx-auto mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className={`rounded-xl shadow-sm border overflow-hidden ${isCritical ? 'border-red-200' : 'border-slate-200 bg-white'}`}>
        <div className={`px-6 py-4 border-b flex items-center justify-between ${isCritical ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-100'}`}>
          <h3 className="text-lg font-semibold flex items-center gap-2 text-slate-800">
            {isCritical ? <XCircle className="w-5 h-5 text-red-600" /> : <Database className="w-5 h-5 text-blue-600" />}
            Data Validation Report
          </h3>
          <span className="text-sm font-medium px-3 py-1 bg-white rounded-full border shadow-sm text-slate-600">
            {initialRows.toLocaleString()} Total Rows Processed
          </span>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="bg-green-50 rounded-lg p-4 border border-green-100 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-sm font-medium text-green-700">Valid Rows</span>
                </div>
                <p className="text-2xl font-bold text-green-800">{cleanRows.toLocaleString()}</p>
              </div>
              <div className="text-green-600/20">
                 <CheckCircle className="w-12 h-12" />
              </div>
            </div>

            <div className={`${invalidRows > 0 ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'} rounded-lg p-4 border flex items-center justify-between`}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className={`w-4 h-4 ${invalidRows > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
                  <span className={`text-sm font-medium ${invalidRows > 0 ? 'text-amber-700' : 'text-slate-500'}`}>Invalid Rows Ignored</span>
                </div>
                <p className={`text-2xl font-bold ${invalidRows > 0 ? 'text-amber-800' : 'text-slate-600'}`}>
                  {invalidRows.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {errors && errors.length > 0 && (
            <div className="mt-6 border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
                <span className="text-sm font-semibold text-slate-700">Detailed Error Log (First 100 errors)</span>
                <span className="text-xs text-slate-500 bg-white px-2 py-1 rounded border shadow-sm">
                  {errors.length} issues found
                </span>
              </div>
              <div className="max-h-60 overflow-y-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 sticky top-0 shadow-sm">
                    <tr>
                      <th className="px-4 py-2 font-medium">Row</th>
                      <th className="px-4 py-2 font-medium">Column</th>
                      <th className="px-4 py-2 font-medium">Error Type</th>
                      <th className="px-4 py-2 font-medium">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {errors.slice(0, 100).map((err, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-4 py-2 text-slate-500 font-mono text-xs">#{err.row}</td>
                        <td className="px-4 py-2 font-medium text-slate-700">{err.column}</td>
                        <td className="px-4 py-2">
                          <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700">
                            {err.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-slate-600">{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
