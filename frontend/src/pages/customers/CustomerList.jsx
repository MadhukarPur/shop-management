import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCustomers, useCreateCustomer } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { formatCurrency, formatDate, loyaltyTier } from "../../utils/format";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1),
  phone: z.string().min(10),
  address: z.string().optional(),
  city: z.string().optional(),
  gstin: z.string().optional(),
  notes: z.string().optional(),
});

function CustomerForm({ onSubmit, loading }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div><label className="label">Name *</label><input className="input" {...register("name")} />{errors.name && <p className="text-xs text-red-500 mt-1">Required</p>}</div>
        <div><label className="label">Phone *</label><input className="input" type="tel" {...register("phone")} />{errors.phone && <p className="text-xs text-red-500 mt-1">Required</p>}</div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className="label">City</label><input className="input" {...register("city")} /></div>
        <div><label className="label">GSTIN</label><input className="input font-mono" {...register("gstin")} /></div>
      </div>
      <div><label className="label">Address</label><textarea className="input resize-none" rows={2} {...register("address")} /></div>
      <div><label className="label">Notes</label><input className="input" {...register("notes")} /></div>
      <div className="flex justify-end"><button type="submit" className="btn-primary" disabled={loading}>{loading ? "Saving…" : "Add Customer"}</button></div>
    </form>
  );
}

export default function CustomerList() {
  const [search, setSearch] = useState("");
  const [hasUdhaar, setHasUdhaar] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const { data: customers = [], isLoading } = useCustomers({
    search: search || undefined,
    has_udhaar: hasUdhaar || undefined,
  });
  const createCustomer = useCreateCustomer();

  const handleCreate = async (data) => {
    try {
      const c = await createCustomer.mutateAsync(data);
      showToast("Customer added", "success");
      setShowAdd(false);
      navigate(`/customers/${c.id}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to add customer", "error");
    }
  };

  if (isLoading) return <PageSpinner />;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Customers</h1><p className="page-subtitle">{customers.length} customers</p></div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> Add Customer</button>
      </div>

      <div className="card p-4 mb-6 flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search by name or phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-lg text-sm cursor-pointer">
          <input type="checkbox" checked={hasUdhaar} onChange={(e) => setHasUdhaar(e.target.checked)} />
          Has Outstanding Balance
        </label>
      </div>

      {customers.length === 0 ? (
        <EmptyState title="No customers found" action={<button className="btn-primary" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> Add Customer</button>} />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Name</th><th className="th">Phone</th>
                <th className="th">City</th><th className="th">Loyalty</th>
                <th className="th">Tier</th><th className="th">Outstanding</th>
                <th className="th">Total Spend</th><th className="th">Last Visit</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => {
                const tier = loyaltyTier(c.loyalty_points);
                return (
                  <tr key={c.id} className="tr-hover cursor-pointer" onClick={() => navigate(`/customers/${c.id}`)}>
                    <td className="td font-medium">{c.name}</td>
                    <td className="td text-slate-500">{c.phone}</td>
                    <td className="td text-slate-400">{c.city || "-"}</td>
                    <td className="td">{c.loyalty_points} pts</td>
                    <td className="td"><span className={tier.color}>{tier.label}</span></td>
                    <td className="td">
                      {parseFloat(c.credit_balance) > 0 ? (
                        <span className="text-amber-600 font-medium">{formatCurrency(c.credit_balance)}</span>
                      ) : <span className="text-slate-400">-</span>}
                    </td>
                    <td className="td">{formatCurrency(c.total_purchases)}</td>
                    <td className="td text-xs text-slate-400">{formatDate(c.last_visit_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Customer">
        <CustomerForm onSubmit={handleCreate} loading={createCustomer.isPending} />
      </Modal>
    </div>
  );
}
