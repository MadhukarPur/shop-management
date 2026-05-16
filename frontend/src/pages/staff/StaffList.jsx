import { useState } from "react";
import { Plus, Search, RefreshCw } from "lucide-react";
import { useStaff, useCreateStaff, useUpdateStaff } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { useAuthStore } from "../../store/authStore";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";
import { roleBadge, formatDateTime } from "../../utils/format";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const staffSchema = z.object({
  username: z.string().min(3),
  first_name: z.string().min(1),
  last_name: z.string().default(""),
  email: z.string().email().optional().or(z.literal("")),
  role: z.enum(["ADMIN", "MANAGER", "CASHIER", "STOREKEEPER"]),
  pin: z.string().length(4).regex(/^\d+$/, "PIN must be 4 digits"),
});

function StaffForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(staffSchema),
    defaultValues: defaultValues || { role: "CASHIER" },
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">First Name *</label>
          <input className="input" {...register("first_name")} />
          {errors.first_name && <p className="text-xs text-red-500 mt-1">{errors.first_name.message}</p>}
        </div>
        <div>
          <label className="label">Last Name</label>
          <input className="input" {...register("last_name")} />
        </div>
      </div>
      <div>
        <label className="label">Username *</label>
        <input className="input" {...register("username")} />
        {errors.username && <p className="text-xs text-red-500 mt-1">{errors.username.message}</p>}
      </div>
      <div>
        <label className="label">Email</label>
        <input className="input" type="email" {...register("email")} />
      </div>
      <div>
        <label className="label">Role *</label>
        <select className="input" {...register("role")}>
          {["ADMIN", "MANAGER", "CASHIER", "STOREKEEPER"].map(r => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">PIN (4 digits) *</label>
        <input className="input" type="password" maxLength={4} {...register("pin")} />
        {errors.pin && <p className="text-xs text-red-500 mt-1">{errors.pin.message}</p>}
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Saving…" : "Save Staff"}
        </button>
      </div>
    </form>
  );
}

export default function StaffList() {
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const { staff: currentStaff } = useAuthStore();
  const { showToast } = useToastStore();

  const { data: staffList = [], isLoading, refetch } = useStaff({ search: search || undefined });
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();

  const handleCreate = async (data) => {
    try {
      await createStaff.mutateAsync(data);
      showToast("Staff created successfully", "success");
      setShowAdd(false);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to create staff", "error");
    }
  };

  const handleDeactivate = async (s) => {
    try {
      await updateStaff.mutateAsync({ id: s.id, is_active: false });
      showToast("Staff deactivated", "success");
    } catch {
      showToast("Failed to deactivate", "error");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Staff Management</h1>
          <p className="page-subtitle">{staffList.length} staff members</p>
        </div>
        {currentStaff?.role === "ADMIN" && (
          <button className="btn-primary" onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" /> Add Staff
          </button>
        )}
      </div>

      {/* Search */}
      <div className="card p-4 mb-6 flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search by name or username…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn-icon" onClick={() => refetch()} title="Refresh">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Table */}
      <div className="table-wrap">
        {isLoading ? (
          <div className="p-8 text-center text-slate-400">Loading…</div>
        ) : staffList.length === 0 ? (
          <EmptyState title="No staff found" description="Add your first staff member" />
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Name</th>
                <th className="th">Username</th>
                <th className="th">Role</th>
                <th className="th">Status</th>
                <th className="th">Last Login</th>
                {currentStaff?.role === "ADMIN" && <th className="th">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {staffList.map((s) => (
                <tr key={s.id} className="tr-hover">
                  <td className="td font-medium">{s.first_name} {s.last_name}</td>
                  <td className="td text-slate-500">{s.username}</td>
                  <td className="td"><span className={roleBadge(s.role)}>{s.role}</span></td>
                  <td className="td">
                    <span className={s.is_active ? "badge-green" : "badge-red"}>{s.is_active ? "Active" : "Inactive"}</span>
                  </td>
                  <td className="td text-slate-400 text-xs">{formatDateTime(s.last_login)}</td>
                  {currentStaff?.role === "ADMIN" && (
                    <td className="td">
                      {s.is_active && s.id !== currentStaff.id && (
                        <button
                          className="text-xs text-red-500 hover:text-red-700"
                          onClick={() => handleDeactivate(s)}
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Staff Member">
        <StaffForm onSubmit={handleCreate} loading={createStaff.isPending} />
      </Modal>
    </div>
  );
}
