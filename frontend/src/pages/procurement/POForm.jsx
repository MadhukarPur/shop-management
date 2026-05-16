import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, X, Search } from "lucide-react";
import { useSuppliers, useItemSearch, useCreatePO } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { formatCurrency } from "../../utils/format";

export default function POForm() {
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [expectedAt, setExpectedAt] = useState("");
  const [lineItems, setLineItems] = useState([]);
  const [itemQuery, setItemQuery] = useState("");
  const [showItemDrop, setShowItemDrop] = useState(false);

  const { data: suppliers = [] } = useSuppliers({});
  const { data: itemResults = [] } = useItemSearch(itemQuery.length >= 1 ? itemQuery : null);
  const createPO = useCreatePO();

  const addItem = (item) => {
    if (lineItems.find((l) => l.item_id === item.id)) { setItemQuery(""); return; }
    setLineItems((prev) => [...prev, {
      item_id: item.id, item_name: item.name, sku: item.sku,
      qty_ordered: 1, cost_price: parseFloat(item.selling_price) * 0.7,
    }]);
    setItemQuery("");
    setShowItemDrop(false);
  };

  const updateLine = (idx, field, value) => {
    setLineItems((prev) => prev.map((l, i) => i === idx ? { ...l, [field]: value } : l));
  };

  const removeLine = (idx) => setLineItems((prev) => prev.filter((_, i) => i !== idx));

  const total = lineItems.reduce((acc, l) => acc + parseFloat(l.qty_ordered) * parseFloat(l.cost_price), 0);

  const handleSubmit = async () => {
    if (!supplierId) { showToast("Select a supplier", "warning"); return; }
    if (lineItems.length === 0) { showToast("Add at least one item", "warning"); return; }
    try {
      const po = await createPO.mutateAsync({
        supplier_id: parseInt(supplierId),
        notes: notes || undefined,
        expected_at: expectedAt || undefined,
        items: lineItems.map((l) => ({
          item_id: l.item_id,
          qty_ordered: parseFloat(l.qty_ordered),
          cost_price: parseFloat(l.cost_price),
        })),
      });
      showToast(`PO ${po.po_number} created`, "success");
      navigate(`/procurement/${po.id}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to create PO", "error");
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="page-header">
        <div><h1 className="page-title">New Purchase Order</h1></div>
        <button className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5 space-y-4">
          <div>
            <label className="label">Supplier *</label>
            <select className="input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Select supplier…</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Expected Delivery</label>
            <input className="input" type="date" value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input resize-none" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="card p-5">
          <p className="section-label mb-3">Add Items</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search items…"
              value={itemQuery}
              onChange={(e) => { setItemQuery(e.target.value); setShowItemDrop(true); }}
              onBlur={() => setTimeout(() => setShowItemDrop(false), 150)}
            />
            {showItemDrop && itemResults.length > 0 && (
              <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-xl max-h-48 overflow-y-auto">
                {itemResults.map((item) => (
                  <button key={item.id} className="w-full px-4 py-3 text-left hover:bg-slate-50 border-b border-slate-50 last:border-0" onMouseDown={() => addItem(item)}>
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-slate-400">{item.sku}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {lineItems.length > 0 && (
        <div className="table-wrap mb-6">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Item</th><th className="th w-28">Qty Ordered</th>
                <th className="th w-32">Cost Price</th><th className="th w-28 text-right">Line Total</th>
                <th className="th w-10"></th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((line, idx) => (
                <tr key={idx} className="tr-hover">
                  <td className="td">
                    <p className="font-medium text-sm">{line.item_name}</p>
                    <p className="text-xs text-slate-400 font-mono">{line.sku}</p>
                  </td>
                  <td className="td">
                    <input className="input-sm w-20" type="number" min="0.001" step="0.001" value={line.qty_ordered} onChange={(e) => updateLine(idx, "qty_ordered", e.target.value)} />
                  </td>
                  <td className="td">
                    <input className="input-sm w-28" type="number" min="0" step="0.01" value={line.cost_price} onChange={(e) => updateLine(idx, "cost_price", e.target.value)} />
                  </td>
                  <td className="td text-right font-medium">{formatCurrency(parseFloat(line.qty_ordered) * parseFloat(line.cost_price))}</td>
                  <td className="td">
                    <button className="btn-icon p-1 text-red-400 hover:text-red-600" onClick={() => removeLine(idx)}><X className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={3} className="td text-right font-semibold text-slate-700">Total:</td>
                <td className="td text-right font-bold text-lg">{formatCurrency(total)}</td>
                <td className="td" />
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-end gap-3">
        <button className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        <button className="btn-primary" onClick={handleSubmit} disabled={createPO.isPending}>
          {createPO.isPending ? "Creating…" : "Create Purchase Order"}
        </button>
      </div>
    </div>
  );
}
