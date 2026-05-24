import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TrendingUp,
  DollarSign,
  Percent,
  AlertTriangle,
  Download,
  Package
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value);

const sanitizeCell = (val: unknown): string => {
  const str = String(val);
  // Prevent Excel / CSV formula injection when text is copied from PDF
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
};

const Dashboard = () => {
  const { metrics, topDrugs, deadStock, deadStockThreshold, setDeadStockThreshold, data } = useAppStore();

  if (!data || data.length === 0) return null;

  const chartData = {
    labels: topDrugs.map((d) => d.DrugName),
    datasets: [
      {
        label: 'Quantity Sold',
        data: topDrugs.map((d) => d.totalQty),
        backgroundColor: 'rgba(30, 58, 138, 0.85)',
        borderColor: 'rgba(30, 58, 138, 1)',
        borderWidth: 1,
        borderRadius: 6,
        hoverBackgroundColor: 'rgba(30, 58, 138, 1)',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: 'Top 5 Best-Selling Medicines by Volume',
        font: { size: 16, weight: 'bold' as const, family: 'Inter, sans-serif' },
        color: '#1e293b',
        padding: { bottom: 20 },
      },
      tooltip: {
        backgroundColor: '#1e293b',
        padding: 12,
        cornerRadius: 8,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#f1f5f9' },
        ticks: { font: { family: 'Inter, sans-serif' }, color: '#64748b' },
      },
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Inter, sans-serif' }, color: '#64748b' },
      },
    },
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();

      // ── Header ──────────────────────────────────────────────
      doc.setFontSize(20);
      doc.setTextColor(30, 58, 138);
      doc.text('Noor Pharmacy — Analytics Report', 14, 22);

      const today = new Date().toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
      });
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text(`Generated on ${today}`, 14, 29);

      // ── KPIs ────────────────────────────────────────────────
      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139);
      doc.text(`Total Revenue : ${formatCurrency(metrics?.totalRevenue ?? 0)}`, 14, 42);
      doc.text(`Total Profit  : ${formatCurrency(metrics?.totalProfit ?? 0)}`, 14, 49);
      doc.text(`Profit Margin : ${(metrics?.totalMargin ?? 0).toFixed(1)}%`, 14, 56);

      // ── Top Drugs Table ─────────────────────────────────────
      doc.setFontSize(13);
      doc.setTextColor(30, 41, 59);
      doc.text('Top Selling Medicines', 14, 70);

      autoTable(doc, {
        startY: 75,
        head: [['#', 'Drug Name', 'Qty Sold']],
        body: topDrugs.map((d, i) => [i + 1, sanitizeCell(d.DrugName), sanitizeCell(d.totalQty)]),
        theme: 'grid',
        headStyles: { fillColor: [30, 58, 138], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 10 },
      });

      // ── Dead Stock Table ────────────────────────────────────
      const filteredDeadStock = deadStock.filter((d) => d.totalQty < deadStockThreshold);
      if (filteredDeadStock.length > 0) {
        const finalY: number = (doc as any).lastAutoTable?.finalY ?? 120;
        doc.setFontSize(13);
        doc.setTextColor(30, 41, 59);
        doc.text('Dead Stock Alert', 14, finalY + 14);

        autoTable(doc, {
          startY: finalY + 19,
          head: [['Drug Name', 'Qty Sold', 'Status']],
          body: filteredDeadStock.map((d) => [
            sanitizeCell(d.DrugName),
            sanitizeCell(d.totalQty),
            d.totalQty === 0 ? 'Zero Velocity' : 'Low Movement',
          ]),
          theme: 'grid',
          headStyles: { fillColor: [245, 158, 11], textColor: 255 },
          alternateRowStyles: { fillColor: [255, 251, 235] },
          styles: { fontSize: 10 },
        });
      }

      doc.save('noor-pharmacy-report.pdf');
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  const filteredDeadStock = deadStock.filter((d) => d.totalQty < deadStockThreshold);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex justify-end">
        <button
          onClick={handleExportPDF}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-900 text-white rounded-lg hover:bg-blue-800 active:bg-blue-950 transition-colors shadow-sm text-sm font-medium"
        >
          <Download className="w-4 h-4" />
          Export PDF Report
        </button>
      </div>

      <div className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <DollarSign className="w-6 h-6 text-blue-900" />
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Revenue</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{formatCurrency(metrics?.totalRevenue ?? 0)}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-700" />
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Profit</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{formatCurrency(metrics?.totalProfit ?? 0)}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Percent className="w-6 h-6 text-purple-700" />
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Profit Margin</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{(metrics?.totalMargin ?? 0).toFixed(1)}%</p>
          </div>
        </div>

        {/* Charts & Dead Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="h-80">
              <Bar data={chartData} options={chartOptions} />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <h3 className="text-lg font-semibold text-slate-800">Dead Stock Alert</h3>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500 font-medium">Threshold:</label>
                <input
                  type="number"
                  value={deadStockThreshold}
                  onChange={(e) => setDeadStockThreshold(Number(e.target.value))}
                  className="w-20 px-2 py-1 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>
            </div>

            {filteredDeadStock.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                <Package className="w-12 h-12 mb-2 opacity-50" />
                <p className="text-sm font-medium">No dead stock items below threshold</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200 max-h-72 overflow-y-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0">
                    <tr>
                      <th className="px-4 py-3">Drug Name</th>
                      <th className="px-4 py-3 text-right">Qty Sold</th>
                      <th className="px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDeadStock.map((drug, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-800">{drug.DrugName}</td>
                        <td className="px-4 py-3 text-right text-slate-600">{drug.totalQty}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              drug.totalQty === 0
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {drug.totalQty === 0 ? 'Zero Velocity' : 'Low Movement'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;