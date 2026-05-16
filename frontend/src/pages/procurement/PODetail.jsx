import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { usePO, useSendPO, useReceivePO } from "../../api/hooks";
import { formatCurrency, formatDate, formatDateTime, statusBadge } from "../../utils/format";
import { useToastStore } from "../../store/toastStore";
import { PageSpinner } from "../../components/ui/Spinner";
import Modal from "../../components/ui/Modal";

export default function PODetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToastStore();
  const [showReceive, setShowReceive] = useState(false);
  const [receivedQtys, setReceivedQtys] = useState({});

  const { data: po, isLoading } = usePO(id);
  const sendPO = useSendPO();
  const receivePO = useReceivePO();

  if (isLoading) return <PageSpinner />;
  if (!po) return <div className="text-center py-16 text-slate-400">PO not found</div>;

  const handleSend = async () => {
    try {
      await sendPO.mutateAsync(parseInt(id));
      showToast("PO sent to supplier", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed", "error");
    }
  };

  const handleReceive = async () => {
    try {
      const items = po.items.map((item) => ({
        item_id: item.item_id,
        qty_received: parseFloat(receivedQtys[item.item_id] ?? item.qty_ordered),
      }));
      await receivePO.mutateAsync({ id: parseInt(id), items });
      showToast("PO received! Stock updated", "success");
      setShowReceive(false);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed", "error");
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn-icon" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></button>
          <div>
            <h1 className="page-title font-mono">{po.po_number}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className={statusBadge(po.status)}>{po.status}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {po.status === "DRAFT" && (
            <button className="btn-primary" onClick={handleSend} disabled={sendPO.isPending}>Send to Supplier</button>
          )}
          {po.status === "SENT" && (
            <button className="btn-primary" onClick={() => {
              const init = {};
              po.items?.forEach(i => { init[i.item_id] = i.qty_ordered; });
              setReceivedQtys(init);
              setShowReceive(true);
            }}>
              <CheckCircle className="h-4 w-4" /> Mark Received
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="section-label">Supplier</p>
          <p className="font-medium mt-1">{po.supplier?.name}</p>
          {po.supplier?.phone && <p className="text-sm text-slate-400 mt-0.5">{po.supplier.phone}</p>}
        </div>
        <div className="card p-4">
          <p className="section-label">Timeline</p>
          <div className="text-sm mt-1 space-y-1">
            <div className="flex justify-between"><span className="text-slate-400">Created:</span><span>{formatDate(po.created_at)}</span></div>
            {po.ordered_at && <div className="flex justify-between"><span className="text-slate-400">Sent:</span><span>{formatDate(po.ordered_at)}</span></div>}
            {po.expected_at && <div className="flex justify-between"><span className="text-slate-400">Expected:</span><span>{formatDate(po.expected_at)}</span></div>}
            {po.received_at && <div className="flex justify-between"><span className="text-slate-400">Received:</span><span>{formatDate(po.received_at)}</span></div>}
          </div>
        </div>
        <div className="card p-4">
          <p className="section-label">Total</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(po.total_amount)}</p>
          {po.notes && <p className="text-xs text-slate-400 mt-2">{po.notes}</p>}
        </div>
      </div>

      <div className="table-wrap">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">Item</th>
              <th className="th">Ordered</th>
              <th className="th">Received</th>
              <th className="th">Cost Price</th>
              <th className="th text-right">Line Total</th>
            </tr>
          </thead>
          <tbody>
            {po.items?.map((item) => (
              <tr key={item.id} className="tr-hover">
                <td className="td font-medium">Item #{item.item_id}</td>
                <td className="td">{item.qty_ordered}</td>
                <td className="td">{parseFloat(item.qty_received) > 0 ? item.qty_received : "-"}</td>
                <td className="td">{formatCurrency(item.cost_price)}</td>
                <td className="td text-right font-medium">{formatCurrency(parseFloat(item.qty_ordered) * parseFloat(item.cost_price))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showReceive} onClose={() => setShowReceive(false)} title="Mark Items Received" size="lg">
        <div className="space-y-4">
          <p className="text-sm text-slate-500">Confirm quantities received. Stock will be updated automatically.</p>
          <table className="w-full">
            <thead>
              <tr><th className="th">Item</th><th className="th">Ordered</th><th className="th">Received</th></tr>
            </thead>
            <tbody>
              {po.items?.map((item) => (
                <tr key={item.id} className="tr-hover">
                  <td className="td">Item #{item.item_id}</td>
                  <td className="td">{item.qty_ordered}</td>
                  <td className="td">
                    <input
                      className="input-sm w-24"
                      type="number"
                      min="0"
                      step="0.001"
                      value={receivedQtys[item.item_id] ?? item.qty_ordered}
                      onChange={(e) => setReceivedQtys((prev) => ({ ...prev, [item.item_id]: e.target.value }))}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setShowReceive(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleReceive} disabled={receivePO.isPending}>
              {receivePO.isPending ? "Processing…" : "Confirm Receipt"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
