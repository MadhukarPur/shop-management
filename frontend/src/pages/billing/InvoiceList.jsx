import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, FileDown, Printer } from "lucide-react";
import { useInvoices } from "../../api/hooks";
import { formatCurrency, formatDateTime, statusBadge } from "../../utils/format";
import { useAuthStore } from "../../store/authStore";
import { useToastStore } from "../../store/toastStore";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";

const TYPES = ["", "SALE", "RETURN", "ESTIMATE"];
const STATUSES = ["", "PAID", "PARTIAL", "CANCELLED"];

export default function InvoiceList() {
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const { showToast } = useToastStore();

  const { data: invoices = [], isLoading } = useInvoices({
    type: type || undefined,
    status: status || undefined,
  });

  const filtered = search
    ? invoices.filter((inv) => inv.invoice_no.toLowerCase().includes(search.toLowerCase()))
    : invoices;

  if (isLoading) return <PageSpinner />;

  const fetchPdfBlob = async (id) => {
    const res = await fetch(`/api/billing/invoices/${id}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Not authenticated or invoice not found");
    return res.blob();
  };

  const downloadPDF = async (id, no) => {
    setPdfLoadingId(id);
    try {
      const blob = await fetchPdfBlob(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${no}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      showToast("Failed to download PDF", "error");
    } finally {
      setPdfLoadingId(null);
    }
  };

  const printPDF = async (id) => {
    setPdfLoadingId(id);
    try {
      const blob = await fetchPdfBlob(id);
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (win) {
        win.addEventListener("load", () => {
          win.print();
          URL.revokeObjectURL(url);
        });
      } else {
        URL.revokeObjectURL(url);
        showToast("Allow popups to print", "warning");
      }
    } catch {
      showToast("Failed to print", "error");
    } finally {
      setPdfLoadingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">{filtered.length} invoices</p>
        </div>
        <button className="btn-primary" onClick={() => navigate("/billing/new")}>
          <Plus className="h-4 w-4" /> New Invoice
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search invoice number…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1">
          {TYPES.map((t) => (
            <button key={t} onClick={() => setType(t)} className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${type === t ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {t || "All Types"}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${status === s ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {s || "All Status"}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No invoices" description="Create your first invoice" action={<button className="btn-primary" onClick={() => navigate("/billing/new")}><Plus className="h-4 w-4" /> New Invoice</button>} />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Invoice No</th>
                <th className="th">Type</th>
                <th className="th">Date</th>
                <th className="th">Customer</th>
                <th className="th">Total</th>
                <th className="th">Paid</th>
                <th className="th">Due</th>
                <th className="th">Status</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => (
                <tr key={inv.id} className="tr-hover cursor-pointer" onClick={() => navigate(`/billing/${inv.id}`)}>
                  <td className="td font-mono font-semibold text-primary-700">{inv.invoice_no}</td>
                  <td className="td"><span className="badge-gray">{inv.type}</span></td>
                  <td className="td text-xs text-slate-400">{formatDateTime(inv.created_at)}</td>
                  <td className="td text-slate-500">{inv.customer_id ? `#${inv.customer_id}` : "Walk-in"}</td>
                  <td className="td font-medium">{formatCurrency(inv.grand_total)}</td>
                  <td className="td text-emerald-600">{formatCurrency(inv.amount_paid)}</td>
                  <td className="td text-amber-600">{parseFloat(inv.amount_due) > 0 ? formatCurrency(inv.amount_due) : "-"}</td>
                  <td className="td"><span className={statusBadge(inv.status)}>{inv.status}</span></td>
                  <td className="td" onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1">
                      <button
                        className="btn-icon"
                        title="Print"
                        disabled={pdfLoadingId === inv.id}
                        onClick={() => printPDF(inv.id)}
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      <button
                        className="btn-icon"
                        title="Download PDF"
                        disabled={pdfLoadingId === inv.id}
                        onClick={() => downloadPDF(inv.id, inv.invoice_no)}
                      >
                        <FileDown className="h-4 w-4" />
                      </button>
                    </div>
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
