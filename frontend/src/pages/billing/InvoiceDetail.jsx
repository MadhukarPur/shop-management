import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, FileDown, XCircle, Printer } from "lucide-react";
import { useInvoice, useCancelInvoice } from "../../api/hooks";
import { formatCurrency, formatDateTime, statusBadge } from "../../utils/format";
import { useToastStore } from "../../store/toastStore";
import { useAuthStore } from "../../store/authStore";
import { PageSpinner } from "../../components/ui/Spinner";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { useState } from "react";

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToastStore();
  const { staff, token } = useAuthStore();
  const [showCancel, setShowCancel] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const { data: invoice, isLoading } = useInvoice(id);
  const cancelInvoice = useCancelInvoice();

  const fetchPdfBlob = async () => {
    const res = await fetch(`/api/billing/invoices/${id}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to load PDF");
    return res.blob();
  };

  const handleDownloadPdf = async () => {
    setPdfLoading(true);
    try {
      const blob = await fetchPdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${invoice.invoice_no}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      showToast("Failed to download PDF", "error");
    } finally {
      setPdfLoading(false);
    }
  };

  const handlePrint = async () => {
    setPdfLoading(true);
    try {
      const blob = await fetchPdfBlob();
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
      setPdfLoading(false);
    }
  };

  if (isLoading) return <PageSpinner />;
  if (!invoice) return <div className="text-center py-16 text-slate-400">Invoice not found</div>;

  const handleCancel = async () => {
    try {
      await cancelInvoice.mutateAsync(parseInt(id));
      showToast("Invoice cancelled", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to cancel", "error");
    }
  };

  const canCancel = ["ADMIN", "MANAGER"].includes(staff?.role) && invoice.status !== "CANCELLED";

  return (
    <div className="max-w-4xl">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn-icon" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></button>
          <div>
            <h1 className="page-title font-mono">{invoice.invoice_no}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="badge-gray">{invoice.type}</span>
              <span className={statusBadge(invoice.status)}>{invoice.status}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {canCancel && (
            <button className="btn-danger" onClick={() => setShowCancel(true)}>
              <XCircle className="h-4 w-4" /> Cancel Invoice
            </button>
          )}
          <button className="btn-secondary" onClick={handlePrint} disabled={pdfLoading}>
            <Printer className="h-4 w-4" /> {pdfLoading ? "Loading…" : "Print"}
          </button>
          <button className="btn-secondary" onClick={handleDownloadPdf} disabled={pdfLoading}>
            <FileDown className="h-4 w-4" /> {pdfLoading ? "Loading…" : "Download PDF"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="section-label">Invoice Info</p>
          <div className="space-y-1.5 text-sm mt-2">
            <div className="flex justify-between"><span className="text-slate-400">Date:</span><span>{formatDateTime(invoice.created_at)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Staff:</span><span>#{invoice.staff_id}</span></div>
          </div>
        </div>
        <div className="card p-4">
          <p className="section-label">Customer</p>
          <p className="font-medium mt-2">{invoice.customer_id ? `Customer #${invoice.customer_id}` : "Walk-in Customer"}</p>
        </div>
        <div className="card p-4">
          <p className="section-label">Payment Summary</p>
          <div className="space-y-1.5 text-sm mt-2">
            <div className="flex justify-between"><span className="text-slate-400">Total:</span><span className="font-bold">{formatCurrency(invoice.grand_total)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Paid:</span><span className="text-emerald-600">{formatCurrency(invoice.amount_paid)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Due:</span><span className="text-amber-600">{formatCurrency(invoice.amount_due)}</span></div>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="table-wrap mb-4">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">#</th><th className="th">Item</th><th className="th">HSN</th>
              <th className="th">Qty</th><th className="th">Price</th><th className="th">Disc</th>
              <th className="th">Tax%</th><th className="th">Tax</th><th className="th text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map((item, i) => (
              <tr key={item.id} className="tr-hover">
                <td className="td text-slate-400">{i + 1}</td>
                <td className="td font-medium">{item.item_name}</td>
                <td className="td font-mono text-xs text-slate-400">{item.hsn_code || "-"}</td>
                <td className="td">{item.qty}</td>
                <td className="td">{formatCurrency(item.unit_price)}</td>
                <td className="td">{item.discount}%</td>
                <td className="td">{item.tax_slab}%</td>
                <td className="td">{formatCurrency(item.tax_amt)}</td>
                <td className="td text-right font-semibold">{formatCurrency(item.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tax breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <p className="section-label">GST Breakdown</p>
          <div className="space-y-1.5 text-sm mt-2">
            <div className="flex justify-between"><span className="text-slate-400">Subtotal:</span><span>{formatCurrency(invoice.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Discount:</span><span className="text-emerald-600">-{formatCurrency(invoice.discount_amt)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Taxable Amount:</span><span>{formatCurrency(invoice.taxable_amt)}</span></div>
            {parseFloat(invoice.cgst) > 0 && <div className="flex justify-between"><span className="text-slate-400">CGST:</span><span>{formatCurrency(invoice.cgst)}</span></div>}
            {parseFloat(invoice.sgst) > 0 && <div className="flex justify-between"><span className="text-slate-400">SGST:</span><span>{formatCurrency(invoice.sgst)}</span></div>}
            {parseFloat(invoice.igst) > 0 && <div className="flex justify-between"><span className="text-slate-400">IGST:</span><span>{formatCurrency(invoice.igst)}</span></div>}
            {parseFloat(invoice.round_off) !== 0 && <div className="flex justify-between"><span className="text-slate-400">Round-off:</span><span>{formatCurrency(invoice.round_off)}</span></div>}
            <div className="flex justify-between font-bold border-t border-slate-200 pt-2 mt-2 text-base">
              <span>Grand Total:</span><span>{formatCurrency(invoice.grand_total)}</span>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <p className="section-label">Payments</p>
          <div className="space-y-2 mt-2">
            {invoice.payments?.map((p) => (
              <div key={p.id} className="flex justify-between text-sm">
                <div>
                  <span className="badge-gray">{p.mode}</span>
                  {p.reference && <span className="text-xs text-slate-400 ml-2">{p.reference}</span>}
                </div>
                <span className="font-medium">{formatCurrency(p.amount)}</span>
              </div>
            ))}
            {invoice.amount_due > 0 && (
              <div className="flex justify-between text-sm border-t border-slate-200 pt-2 mt-2">
                <span className="font-semibold text-amber-700">Balance Due:</span>
                <span className="font-bold text-amber-700">{formatCurrency(invoice.amount_due)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showCancel}
        onClose={() => setShowCancel(false)}
        onConfirm={handleCancel}
        title="Cancel Invoice"
        message={`Are you sure you want to cancel invoice ${invoice.invoice_no}? This will restore stock and settle any udhaar.`}
        confirmLabel="Yes, Cancel Invoice"
        danger
      />
    </div>
  );
}
