import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { useProfitLoss } from "../../api/hooks";
import { formatCurrency } from "../../utils/format";
import { PageSpinner } from "../../components/ui/Spinner";

export default function ProfitLoss() {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 7) + "-01";
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const { data, isLoading } = useProfitLoss({ from, to });

  const chartData = data ? [
    { name: "Revenue", value: data.revenue },
    { name: "COGS", value: data.cogs },
    { name: "Tax Collected", value: data.total_tax_collected },
    { name: "Gross Profit", value: data.gross_profit },
    { name: "Discounts", value: data.discount_given },
  ] : [];

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Profit & Loss</h1></div>

      <div className="card p-4 mb-6 flex gap-3">
        <div className="flex gap-2 items-center">
          <label className="label mb-0">From:</label>
          <input className="input w-36" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="flex gap-2 items-center">
          <label className="label mb-0">To:</label>
          <input className="input w-36" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {isLoading ? <PageSpinner /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {[
              ["Revenue", data?.revenue, "text-primary-700"],
              ["COGS", data?.cogs, "text-slate-900"],
              ["Gross Profit", data?.gross_profit, data?.gross_profit >= 0 ? "text-emerald-600" : "text-red-600"],
              ["Tax Collected", data?.total_tax_collected, "text-slate-900"],
              ["Discounts Given", data?.discount_given, "text-amber-600"],
            ].map(([label, val, color]) => (
              <div key={label} className="stat-card">
                <p className="section-label">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{formatCurrency(val || 0)}</p>
              </div>
            ))}
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-slate-800 mb-4">Breakdown</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
