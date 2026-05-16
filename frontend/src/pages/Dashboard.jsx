import { useNavigate } from "react-router-dom";
import { TrendingUp, Receipt, CreditCard, AlertTriangle, RefreshCw } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useDashboard } from "../api/hooks";
import { formatCurrency } from "../utils/format";
import { PageSpinner } from "../components/ui/Spinner";

const PIE_COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#3b82f6", "#a855f7", "#ef4444"];

function StatCard({ title, value, sub, color = "text-slate-900", icon: Icon, onClick }) {
  return (
    <div className={`stat-card ${onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""}`} onClick={onClick}>
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        {Icon && <div className="p-2 rounded-lg bg-primary-50"><Icon className="h-5 w-5 text-primary-600" /></div>}
      </div>
      <p className={`text-3xl font-bold mt-2 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, isLoading, refetch, isFetching } = useDashboard();

  if (isLoading) return <PageSpinner />;

  const trend = data?.sales_trend || [];
  const topItems = data?.top_items || [];
  const paymentModes = data?.payment_modes || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live business overview · refreshes every 60s</p>
        </div>
        <button className="btn-icon" onClick={() => refetch()} title="Refresh" disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Today's Sales"
          value={formatCurrency(data?.today_sales || 0)}
          sub={`${data?.today_count || 0} invoices`}
          icon={Receipt}
          onClick={() => navigate("/billing")}
        />
        <StatCard
          title="Monthly Revenue"
          value={formatCurrency(data?.month_sales || 0)}
          sub={`${data?.month_count || 0} invoices this month`}
          icon={TrendingUp}
        />
        <StatCard
          title="Pending Udhaar"
          value={formatCurrency(data?.pending_udhaar || 0)}
          color={parseFloat(data?.pending_udhaar) > 0 ? "text-amber-600" : "text-emerald-600"}
          icon={CreditCard}
          onClick={() => navigate("/udhaar")}
        />
        <StatCard
          title="Low Stock Items"
          value={data?.low_stock_count || 0}
          color={data?.low_stock_count > 0 ? "text-red-600" : "text-emerald-600"}
          sub="items at or below reorder level"
          icon={AlertTriangle}
          onClick={() => navigate("/inventory")}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Sales trend */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-slate-800 mb-4">30-Day Sales Trend</h3>
          {trend.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-300 text-sm">No sales data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d?.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => formatCurrency(v)} labelFormatter={(l) => `Date: ${l}`} />
                <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Payment mode pie */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Payment Modes (7d)</h3>
          {paymentModes.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-300 text-sm">No data</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={paymentModes} dataKey="total" nameKey="mode" cx="50%" cy="50%" outerRadius={60}>
                    {paymentModes.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 mt-2">
                {paymentModes.map((m, i) => (
                  <div key={m.mode} className="flex justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                      <span>{m.mode}</span>
                    </div>
                    <span className="font-medium">{formatCurrency(m.total)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Top items */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Top Selling Items (30 days)</h3>
        {topItems.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-slate-300 text-sm">No sales data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topItems} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={120} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Bar dataKey="revenue" fill="#6366f1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
