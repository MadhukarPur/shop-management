import { useState } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { useSalesReport } from "../../api/hooks";
import { formatCurrency, formatDate } from "../../utils/format";
import { PageSpinner } from "../../components/ui/Spinner";

export default function SalesReport() {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 7) + "-01";
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [groupBy, setGroupBy] = useState("day");

  const { data, isLoading } = useSalesReport({ from, to, group_by: groupBy });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sales Report</h1>
      </div>

      <div className="card p-4 mb-6 flex flex-wrap gap-3">
        <div className="flex gap-2 items-center">
          <label className="label mb-0">From:</label>
          <input className="input w-36" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="flex gap-2 items-center">
          <label className="label mb-0">To:</label>
          <input className="input w-36" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="flex gap-1">
          {["day", "week", "month"].map((g) => (
            <button key={g} onClick={() => setGroupBy(g)} className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${groupBy === g ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {g}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <PageSpinner /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              ["Total Revenue", formatCurrency(data?.summary?.total_revenue)],
              ["Total Tax", formatCurrency(data?.summary?.total_tax)],
              ["Invoices", data?.summary?.invoice_count],
              ["Avg Invoice", formatCurrency(data?.summary?.avg_invoice_value)],
            ].map(([label, val]) => (
              <div key={label} className="stat-card">
                <p className="section-label">{label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{val}</p>
              </div>
            ))}
          </div>

          <div className="card p-5 mb-6">
            <h3 className="font-semibold text-slate-800 mb-4">Revenue Over Time</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data?.data || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} name="Revenue" />
                <Bar dataKey="tax" fill="#c7d2fe" radius={[4, 4, 0, 0]} name="Tax" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="table-wrap">
            <table className="w-full">
              <thead><tr><th className="th">Period</th><th className="th">Revenue</th><th className="th">Tax</th><th className="th">Invoices</th></tr></thead>
              <tbody>
                {(data?.data || []).map((row) => (
                  <tr key={row.period} className="tr-hover">
                    <td className="td font-medium">{row.period}</td>
                    <td className="td">{formatCurrency(row.revenue)}</td>
                    <td className="td text-slate-400">{formatCurrency(row.tax)}</td>
                    <td className="td">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
