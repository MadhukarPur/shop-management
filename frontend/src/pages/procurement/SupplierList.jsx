import { useState } from "react";
import { Plus, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSuppliers, useCreateSupplier } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { formatCurrency } from "../../utils/format";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";

export default function SupplierList() {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gstin, setGstin] = useState("");
  const [city, setCity] = useState("");
  const navigate = useNavigate();
  const { showToast } = useToastStore();
  const { data: suppliers = [], isLoading } = useSuppliers({});
  const createSupplier = useCreateSupplier();

  const handleCreate = async () => {
    if (!name) { showToast("Name is required", "warning"); return; }
    try {
      await createSupplier.mutateAsync({ name, phone: phone || undefined, gstin: gstin || undefined, city: city || undefined });
      showToast("Supplier added", "success");
      setShowAdd(false); setName(""); setPhone(""); setGstin(""); setCity("");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed", "error");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-3">
          <button className="btn-icon" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></button>
          <div><h1 className="page-title">Suppliers</h1></div>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> Add Supplier</button>
      </div>

      {suppliers.length === 0 ? (
        <EmptyState title="No suppliers" action={<button className="btn-primary" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> Add Supplier</button>} />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr><th className="th">Name</th><th className="th">Phone</th><th className="th">City</th><th className="th">GSTIN</th><th className="th">Balance</th></tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id} className="tr-hover">
                  <td className="td font-medium">{s.name}</td>
                  <td className="td text-slate-400">{s.phone || "-"}</td>
                  <td className="td text-slate-400">{s.city || "-"}</td>
                  <td className="td font-mono text-xs text-slate-400">{s.gstin || "-"}</td>
                  <td className="td"><span className={parseFloat(s.balance) > 0 ? "text-amber-600 font-medium" : "text-slate-400"}>{formatCurrency(s.balance)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Supplier" size="sm">
        <div className="space-y-4">
          <div><label className="label">Name *</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label">Phone</label><input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div><label className="label">GSTIN</label><input className="input font-mono" value={gstin} onChange={(e) => setGstin(e.target.value)} /></div>
          <div><label className="label">City</label><input className="input" value={city} onChange={(e) => setCity(e.target.value)} /></div>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleCreate} disabled={createSupplier.isPending}>{createSupplier.isPending ? "Saving…" : "Add Supplier"}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
