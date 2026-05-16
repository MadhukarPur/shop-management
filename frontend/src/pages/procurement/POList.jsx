import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Truck } from "lucide-react";
import { usePOs, useSendPO } from "../../api/hooks";
import { formatCurrency, formatDate, statusBadge } from "../../utils/format";
import { useToastStore } from "../../store/toastStore";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";

const STATUSES = ["", "DRAFT", "SENT", "RECEIVED", "CANCELLED"];

export default function POList() {
  const [status, setStatus] = useState("");
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const { data: pos = [], isLoading } = usePOs({ status: status || undefined });
  const sendPO = useSendPO();

  if (isLoading) return <PageSpinner />;

  const handleSend = async (id, e) => {
    e.stopPropagation();
    try {
      await sendPO.mutateAsync(id);
      showToast("PO sent to supplier", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed", "error");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Purchase Orders</h1>
          <p className="page-subtitle">{pos.length} orders</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => navigate("/procurement/suppliers")}>
            <Truck className="h-4 w-4" /> Suppliers
          </button>
          <button className="btn-primary" onClick={() => navigate("/procurement/new")}>
            <Plus className="h-4 w-4" /> New PO
          </button>
        </div>
      </div>

      <div className="flex gap-1 mb-6">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${status === s ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
            {s || "All"}
          </button>
        ))}
      </div>

      {pos.length === 0 ? (
        <EmptyState title="No purchase orders" action={<button className="btn-primary" onClick={() => navigate("/procurement/new")}><Plus className="h-4 w-4" /> New PO</button>} />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">PO Number</th><th className="th">Supplier</th>
                <th className="th">Status</th><th className="th">Total</th>
                <th className="th">Expected</th><th className="th">Created</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pos.map((po) => (
                <tr key={po.id} className="tr-hover cursor-pointer" onClick={() => navigate(`/procurement/${po.id}`)}>
                  <td className="td font-mono font-semibold text-primary-700">{po.po_number}</td>
                  <td className="td font-medium">{po.supplier?.name || `#${po.supplier_id}`}</td>
                  <td className="td"><span className={statusBadge(po.status)}>{po.status}</span></td>
                  <td className="td font-medium">{formatCurrency(po.total_amount)}</td>
                  <td className="td text-sm text-slate-400">{formatDate(po.expected_at)}</td>
                  <td className="td text-xs text-slate-400">{formatDate(po.created_at)}</td>
                  <td className="td" onClick={(e) => e.stopPropagation()}>
                    {po.status === "DRAFT" && (
                      <button className="btn-secondary text-xs py-1" onClick={(e) => handleSend(po.id, e)}>Send</button>
                    )}
                    {po.status === "SENT" && (
                      <button className="btn-primary text-xs py-1" onClick={(e) => { e.stopPropagation(); navigate(`/procurement/${po.id}`); }}>Receive</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
