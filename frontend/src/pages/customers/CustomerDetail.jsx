import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useCustomer, useCustomerUdhaars, useSettleUdhaar } from "../../api/hooks";
import { formatCurrency, formatDate, formatDateTime, statusBadge, loyaltyTier } from "../../utils/format";
import { PageSpinner } from "../../components/ui/Spinner";
import { useToastStore } from "../../store/toastStore";
import Modal from "../../components/ui/Modal";

const TABS = ["Overview", "Udhaar", "Invoices"];

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToastStore();
  const [tab, setTab] = useState("Overview");
  const [settleUdhaar, setSettleUdhaar] = useState(null);
  const [settleAmt, setSettleAmt] = useState("");

  const { data: customer, isLoading } = useCustomer(id);
  const { data: udhaars = [] } = useCustomerUdhaars(id);
  const settleMutation = useSettleUdhaar();

  if (isLoading) return <PageSpinner />;
  if (!customer) return <div className="text-center py-16 text-slate-400">Customer not found</div>;

  const tier = loyaltyTier(customer.loyalty_points);
  const nextTierPoints = customer.loyalty_points >= 5000 ? null : customer.loyalty_points >= 1000 ? 5000 : 1000;
  const progress = nextTierPoints ? Math.min((customer.loyalty_points / nextTierPoints) * 100, 100) : 100;

  const handleSettle = async () => {
    if (!settleAmt || parseFloat(settleAmt) <= 0) { showToast("Enter amount", "warning"); return; }
    try {
      await settleMutation.mutateAsync({ id: settleUdhaar.id, amount: parseFloat(settleAmt), mode: "CASH" });
      showToast("Payment settled", "success");
      setSettleUdhaar(null);
      setSettleAmt("");
    } catch (err) {
      showToast(err.response?.data?.message || "Settlement failed", "error");
    }
  };

  return (
    <div className="max-w-5xl">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn-icon" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></button>
          <div>
            <h1 className="page-title">{customer.name}</h1>
            <p className="page-subtitle">{customer.phone}</p>
          </div>
        </div>
      </div>

      {/* Profile cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="stat-card text-center">
          <p className="section-label">Visits</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{customer.visit_count}</p>
          <p className="text-xs text-slate-400 mt-1">Last: {formatDate(customer.last_visit_at)}</p>
        </div>
        <div className="stat-card text-center">
          <p className="section-label">Total Spend</p>
          <p className="text-2xl font-bold text-primary-700 mt-1">{formatCurrency(customer.total_purchases)}</p>
        </div>
        <div className="stat-card text-center">
          <p className="section-label">Loyalty Points</p>
          <p className="text-3xl font-bold mt-1 text-slate-900">{customer.loyalty_points}</p>
          <div className="mt-2"><span className={tier.color}>{tier.label}</span></div>
          {nextTierPoints && (
            <div className="mt-2">
              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-primary-500 rounded-full" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-slate-400 mt-1">{nextTierPoints - customer.loyalty_points} pts to next tier</p>
            </div>
          )}
        </div>
        <div className="stat-card text-center">
          <p className="section-label">Outstanding</p>
          <p className={`text-2xl font-bold mt-1 ${parseFloat(customer.credit_balance) > 0 ? "text-amber-600" : "text-emerald-600"}`}>
            {formatCurrency(customer.credit_balance)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Limit: {formatCurrency(customer.credit_limit)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-slate-200">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t ? "border-primary-600 text-primary-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="card p-6">
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              ["City", customer.city], ["GSTIN", customer.gstin],
              ["Address", customer.address], ["Notes", customer.notes],
              ["Member Since", formatDate(customer.created_at)],
            ].map(([label, value]) => value && (
              <div key={label}><span className="text-slate-400">{label}: </span><span>{value}</span></div>
            ))}
          </div>
        </div>
      )}

      {tab === "Udhaar" && (
        <div className="table-wrap">
          {udhaars.length === 0 ? (
            <div className="p-8 text-center text-slate-400">No outstanding credit</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Invoice</th><th className="th">Original</th>
                  <th className="th">Paid</th><th className="th">Due</th>
                  <th className="th">Due Date</th><th className="th">Status</th>
                  <th className="th">Action</th>
                </tr>
              </thead>
              <tbody>
                {udhaars.map((u) => (
                  <tr key={u.id} className="tr-hover">
                    <td className="td font-mono text-primary-700 cursor-pointer" onClick={() => navigate(`/billing/${u.invoice_id}`)}>#{u.invoice_id}</td>
                    <td className="td">{formatCurrency(u.amount_original)}</td>
                    <td className="td text-emerald-600">{formatCurrency(u.amount_paid)}</td>
                    <td className="td font-medium text-amber-600">{formatCurrency(u.amount_due)}</td>
                    <td className="td text-xs text-slate-400">{formatDate(u.due_date)}</td>
                    <td className="td"><span className={statusBadge(u.status)}>{u.status}</span></td>
                    <td className="td">
                      {u.status !== "SETTLED" && (
                        <button className="text-xs text-primary-600 hover:underline" onClick={() => { setSettleUdhaar(u); setSettleAmt(u.amount_due); }}>
                          Settle
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "Invoices" && (
        <div className="text-center py-8 text-slate-400 text-sm">
          <button className="btn-primary" onClick={() => navigate(`/billing?customer_id=${id}`)}>View All Invoices</button>
        </div>
      )}

      <Modal open={!!settleUdhaar} onClose={() => setSettleUdhaar(null)} title="Settle Payment" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Outstanding amount: <strong>{formatCurrency(settleUdhaar?.amount_due)}</strong></p>
          <div><label className="label">Amount to Settle (₹)</label><input className="input" type="number" step="0.01" value={settleAmt} onChange={(e) => setSettleAmt(e.target.value)} /></div>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setSettleUdhaar(null)}>Cancel</button>
            <button className="btn-primary" onClick={handleSettle} disabled={settleMutation.isPending}>
              {settleMutation.isPending ? "Processing…" : "Settle Payment"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
