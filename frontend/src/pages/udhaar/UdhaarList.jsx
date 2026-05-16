import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUdhaars, useSettleUdhaar } from "../../api/hooks";
import { formatCurrency, formatDate, statusBadge } from "../../utils/format";
import { useToastStore } from "../../store/toastStore";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";

export default function UdhaarList() {
  const [statusFilter, setStatusFilter] = useState("");
  const [settleTarget, setSettleTarget] = useState(null);
  const [settleAmt, setSettleAmt] = useState("");
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const { data: udhaars = [], isLoading } = useUdhaars({ status: statusFilter || undefined });
  const settleMutation = useSettleUdhaar();

  if (isLoading) return <PageSpinner />;

  const handleSettle = async () => {
    try {
      await settleMutation.mutateAsync({ id: settleTarget.id, amount: parseFloat(settleAmt), mode: "CASH" });
      showToast("Payment settled", "success");
      setSettleTarget(null);
      setSettleAmt("");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed", "error");
    }
  };

  const totalPending = udhaars.filter(u => u.status !== "SETTLED").reduce((a, u) => a + parseFloat(u.amount_due), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Udhaar (Credit)</h1>
          <p className="page-subtitle">Total outstanding: {formatCurrency(totalPending)}</p>
        </div>
        <div className="flex gap-1">
          {["", "PENDING", "PARTIAL", "SETTLED"].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${statusFilter === s ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {s || "All"}
            </button>
          ))}
        </div>
      </div>

      {udhaars.length === 0 ? (
        <EmptyState title="No udhaar records" description="All bills are settled!" />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Customer</th><th className="th">Invoice</th>
                <th className="th">Original</th><th className="th">Paid</th>
                <th className="th">Due</th><th className="th">Due Date</th>
                <th className="th">Status</th><th className="th">Action</th>
              </tr>
            </thead>
            <tbody>
              {udhaars.map((u) => {
                const isOverdue = u.due_date && new Date(u.due_date) < new Date() && u.status !== "SETTLED";
                return (
                  <tr key={u.id} className={`tr-hover ${isOverdue ? "bg-red-50" : ""}`}>
                    <td className="td">
                      <button className="text-primary-600 hover:underline text-sm font-medium" onClick={() => navigate(`/customers/${u.customer_id}`)}>
                        #{u.customer_id}
                      </button>
                    </td>
                    <td className="td">
                      <button className="text-primary-600 hover:underline text-sm font-mono" onClick={() => navigate(`/billing/${u.invoice_id}`)}>
                        #{u.invoice_id}
                      </button>
                    </td>
                    <td className="td">{formatCurrency(u.amount_original)}</td>
                    <td className="td text-emerald-600">{formatCurrency(u.amount_paid)}</td>
                    <td className="td font-semibold text-amber-600">{formatCurrency(u.amount_due)}</td>
                    <td className="td text-xs text-slate-400">
                      <span className={isOverdue ? "text-red-600 font-medium" : ""}>{formatDate(u.due_date)}</span>
                      {isOverdue && <span className="ml-1 badge-red text-xs">Overdue</span>}
                    </td>
                    <td className="td"><span className={statusBadge(u.status)}>{u.status}</span></td>
                    <td className="td">
                      {u.status !== "SETTLED" && (
                        <button className="btn-secondary text-xs py-1" onClick={() => { setSettleTarget(u); setSettleAmt(u.amount_due); }}>
                          Settle
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!settleTarget} onClose={() => setSettleTarget(null)} title="Settle Udhaar" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Settle payment for Customer #{settleTarget?.customer_id}</p>
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm">
            <p className="text-amber-800">Outstanding: <strong>{formatCurrency(settleTarget?.amount_due)}</strong></p>
          </div>
          <div><label className="label">Amount (₹)</label><input className="input text-lg" type="number" step="0.01" value={settleAmt} onChange={(e) => setSettleAmt(e.target.value)} autoFocus /></div>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setSettleTarget(null)}>Cancel</button>
            <button className="btn-primary" onClick={handleSettle} disabled={settleMutation.isPending}>
              {settleMutation.isPending ? "Processing…" : "Confirm Settlement"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
