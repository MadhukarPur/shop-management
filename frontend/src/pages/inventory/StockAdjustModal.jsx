import { useState } from "react";
import { useAdjustStock } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { formatQty } from "../../utils/format";
import Modal from "../../components/ui/Modal";

const REASONS = ["RECOUNT", "DAMAGE", "RESTOCK", "SAMPLE", "RETURN", "THEFT"];

export default function StockAdjustModal({ item, onClose }) {
  const currentQty = parseFloat(item.stock?.qty_on_hand || 0);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("RECOUNT");
  const [notes, setNotes] = useState("");
  const adjustStock = useAdjustStock();
  const { showToast } = useToastStore();

  const deltaNum = parseFloat(delta) || 0;
  const newQty = currentQty + deltaNum;

  const handleSubmit = async () => {
    if (!delta || delta === "0") { showToast("Enter a quantity change", "warning"); return; }
    try {
      await adjustStock.mutateAsync({
        item_id: item.id,
        qty_before: currentQty,
        qty_delta: deltaNum,
        reason,
        notes: notes || undefined,
      });
      showToast("Stock adjusted successfully", "success");
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || "Adjustment failed", "error");
    }
  };

  return (
    <Modal open onClose={onClose} title="Adjust Stock" size="sm">
      <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-4 grid grid-cols-3 text-center gap-4">
          <div><p className="text-xs text-slate-400">Before</p><p className="text-xl font-bold">{formatQty(currentQty)}</p></div>
          <div><p className="text-xs text-slate-400">Change</p>
            <p className={`text-xl font-bold ${deltaNum > 0 ? "text-emerald-600" : deltaNum < 0 ? "text-red-600" : "text-slate-400"}`}>
              {deltaNum > 0 ? "+" : ""}{formatQty(deltaNum) || "0"}
            </p>
          </div>
          <div><p className="text-xs text-slate-400">After</p>
            <p className={`text-xl font-bold ${newQty < 0 ? "text-red-600" : "text-slate-900"}`}>{formatQty(newQty)}</p>
          </div>
        </div>

        <div>
          <label className="label">Quantity Change</label>
          <input
            className="input"
            type="number"
            step="0.001"
            placeholder="Enter + to add, - to remove (e.g. -5, +10)"
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            autoFocus
          />
          <p className="text-xs text-slate-400 mt-1">Use negative for removal (damage, sales returns, etc.)</p>
        </div>

        <div>
          <label className="label">Reason *</label>
          <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea className="input resize-none" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div className="flex justify-end gap-3">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleSubmit}
            disabled={adjustStock.isPending || newQty < 0}
          >
            {adjustStock.isPending ? "Adjusting…" : "Confirm Adjustment"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
