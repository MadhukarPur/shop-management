import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Plus, Minus, Printer, UserPlus, FileDown, CheckCircle } from "lucide-react";
import { useItemSearch, useCustomerSearch, useCreateInvoice, useCreateCustomer } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { useAuthStore } from "../../store/authStore";
import { formatCurrency, formatQty } from "../../utils/format";
import Modal from "../../components/ui/Modal";

const TAX_SLABS = [0, 5, 12, 18, 28];
const PAYMENT_MODES = ["CASH", "UPI", "CARD", "CHEQUE"];
const MODE_COLORS = {
  CASH: "bg-emerald-100 text-emerald-700 border-emerald-300",
  UPI: "bg-blue-100 text-blue-700 border-blue-300",
  CARD: "bg-violet-100 text-violet-700 border-violet-300",
  CHEQUE: "bg-amber-100 text-amber-700 border-amber-300",
};

function calcLine(item) {
  const base = parseFloat(item.unit_price) * (1 - parseFloat(item.discount || 0) / 100);
  const qty = parseFloat(item.qty);
  const lineBase = base * qty;
  const taxAmt = lineBase * (parseFloat(item.tax_slab) / 100);
  return { lineBase, taxAmt, lineTotal: lineBase + taxAmt };
}

export default function NewInvoice() {
  const navigate = useNavigate();
  const { showToast } = useToastStore();
  const { token } = useAuthStore();
  const createInvoice = useCreateInvoice();
  const createCustomer = useCreateCustomer();

  // Cart state
  const [cartItems, setCartItems] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [walkIn, setWalkIn] = useState(true);
  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState("CASH");
  const [amountReceived, setAmountReceived] = useState("");
  const [notes, setNotes] = useState("");
  const [invoiceType, setInvoiceType] = useState("SALE");
  const [successInvoice, setSuccessInvoice] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  // Search state
  const [itemQuery, setItemQuery] = useState("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");

  const itemSearchRef = useRef(null);
  const { data: itemResults = [] } = useItemSearch(itemQuery.length >= 1 ? itemQuery : null);
  const { data: customerResults = [] } = useCustomerSearch(customerQuery.length >= 2 ? customerQuery : null);

  // Focus item search on "/" keypress
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "/" && document.activeElement.tagName === "BODY") {
        e.preventDefault();
        itemSearchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const addToCart = (item) => {
    setCartItems((prev) => {
      const existing = prev.find((c) => c.item_id === item.id);
      if (existing) return prev.map((c) => c.item_id === item.id ? { ...c, qty: parseFloat(c.qty) + 1 } : c);
      return [...prev, {
        item_id: item.id, item_name: item.name, sku: item.sku,
        qty: 1, unit_price: parseFloat(item.selling_price),
        discount: 0, tax_slab: item.tax_slab,
        max_stock: parseFloat(item.stock?.qty_on_hand || 999),
      }];
    });
    setItemQuery("");
    setShowItemDropdown(false);
    itemSearchRef.current?.focus();
  };

  const updateCartItem = (idx, field, value) => {
    setCartItems((prev) => prev.map((c, i) => i === idx ? { ...c, [field]: value } : c));
  };

  const removeCartItem = (idx) => setCartItems((prev) => prev.filter((_, i) => i !== idx));

  // Totals
  const subtotal = cartItems.reduce((acc, item) => acc + calcLine(item).lineBase, 0);
  const discountAmt = subtotal * (invoiceDiscount / 100);
  const taxableAmt = subtotal - discountAmt;
  const totalTax = cartItems.reduce((acc, item) => acc + calcLine(item).taxAmt, 0) * (1 - invoiceDiscount / 100);
  const grandTotal = Math.round(taxableAmt + totalTax);
  const received = parseFloat(amountReceived) || 0;
  const balanceDue = grandTotal - received;

  const resetForm = () => {
    setCartItems([]);
    setCustomer(null);
    setWalkIn(true);
    setInvoiceDiscount(0);
    setPaymentMode("CASH");
    setAmountReceived("");
    setNotes("");
    setInvoiceType("SALE");
    setSuccessInvoice(null);
  };

  const fetchPdfBlob = async (invoiceId) => {
    const res = await fetch(`/api/billing/invoices/${invoiceId}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to load PDF");
    return res.blob();
  };

  const handleDownloadPdf = async (inv) => {
    setPdfLoading(true);
    try {
      const blob = await fetchPdfBlob(inv.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${inv.invoice_no}.pdf`;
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

  const handlePrint = async (inv) => {
    setPdfLoading(true);
    try {
      const blob = await fetchPdfBlob(inv.id);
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

  const handleSubmit = async () => {
    if (cartItems.length === 0) { showToast("Add at least one item", "warning"); return; }
    if (received <= 0 && balanceDue > 0 && walkIn) { showToast("Enter amount received", "warning"); return; }
    if (!walkIn && !customer && balanceDue > 0) { showToast("Select a customer for credit transactions", "warning"); return; }

    const payments = received > 0 ? [{ mode: paymentMode, amount: Math.min(received, grandTotal), reference: null }] : [];
    const payload = {
      type: invoiceType,
      customer_id: customer?.id || null,
      invoice_discount: invoiceDiscount,
      notes: notes || null,
      items: cartItems.map((c) => ({
        item_id: c.item_id,
        qty: parseFloat(c.qty),
        unit_price: parseFloat(c.unit_price),
        discount: parseFloat(c.discount || 0),
      })),
      payments,
    };

    try {
      const invoice = await createInvoice.mutateAsync(payload);
      setSuccessInvoice(invoice);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to create invoice", "error");
    }
  };

  const handleAddCustomer = async () => {
    if (!newCustomerName || !newCustomerPhone) { showToast("Name and phone are required", "warning"); return; }
    try {
      const c = await createCustomer.mutateAsync({ name: newCustomerName, phone: newCustomerPhone });
      setCustomer(c);
      setWalkIn(false);
      setShowAddCustomer(false);
      showToast("Customer added", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to add customer", "error");
    }
  };

  return (
    <div className="flex gap-6 h-[calc(100vh-120px)] min-h-0">
      {/* Left: Cart (60%) */}
      <div className="flex-[3] flex flex-col gap-4 min-h-0">
        <div className="page-header mb-0">
          <div>
            <h1 className="page-title">New Invoice</h1>
          </div>
          <div className="flex gap-2">
            {["SALE", "RETURN", "ESTIMATE"].map((t) => (
              <button
                key={t}
                onClick={() => setInvoiceType(t)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${invoiceType === t ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Item search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            ref={itemSearchRef}
            className="input pl-9 text-base"
            placeholder="Search items (press / to focus)…"
            value={itemQuery}
            onChange={(e) => { setItemQuery(e.target.value); setShowItemDropdown(true); }}
            onFocus={() => setShowItemDropdown(true)}
            onBlur={() => setTimeout(() => setShowItemDropdown(false), 150)}
          />
          {showItemDropdown && itemResults.length > 0 && (
            <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-xl max-h-64 overflow-y-auto">
              {itemResults.map((item) => (
                <button
                  key={item.id}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-primary-50 text-left border-b border-slate-50 last:border-0"
                  onMouseDown={() => addToCart(item)}
                >
                  <div>
                    <p className="font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-400">{item.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-primary-700">{formatCurrency(item.selling_price)}</p>
                    <p className={`text-xs ${parseFloat(item.stock?.qty_on_hand || 0) <= 0 ? "text-red-500" : "text-slate-400"}`}>
                      Stock: {formatQty(item.stock?.qty_on_hand || 0)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cart table */}
        <div className="flex-1 overflow-y-auto card">
          {cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-2">
              <Search className="h-12 w-12" />
              <p className="text-sm">Search and add items above</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="sticky top-0">
                <tr>
                  <th className="th">Item</th>
                  <th className="th w-24">Qty</th>
                  <th className="th w-28">Price</th>
                  <th className="th w-20">Disc%</th>
                  <th className="th w-24">Tax%</th>
                  <th className="th w-28 text-right">Total</th>
                  <th className="th w-10"></th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map((item, idx) => {
                  const { lineTotal } = calcLine(item);
                  return (
                    <tr key={idx} className="tr-hover">
                      <td className="td">
                        <p className="font-medium text-sm">{item.item_name}</p>
                        <p className="text-xs text-slate-400 font-mono">{item.sku}</p>
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-1">
                          <button className="btn-icon p-1" onClick={() => updateCartItem(idx, "qty", Math.max(0.001, parseFloat(item.qty) - 1))}>
                            <Minus className="h-3 w-3" />
                          </button>
                          <input
                            className="input-sm w-14 text-center"
                            type="number"
                            min="0.001"
                            step="0.001"
                            value={item.qty}
                            onChange={(e) => updateCartItem(idx, "qty", e.target.value)}
                          />
                          <button className="btn-icon p-1" onClick={() => updateCartItem(idx, "qty", parseFloat(item.qty) + 1)}>
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="td">
                        <input
                          className="input-sm w-24"
                          type="number"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => updateCartItem(idx, "unit_price", e.target.value)}
                        />
                      </td>
                      <td className="td">
                        <input
                          className="input-sm w-16"
                          type="number"
                          min="0"
                          max="100"
                          value={item.discount}
                          onChange={(e) => updateCartItem(idx, "discount", e.target.value)}
                        />
                      </td>
                      <td className="td">
                        <select
                          className="input-sm w-16"
                          value={item.tax_slab}
                          onChange={(e) => updateCartItem(idx, "tax_slab", parseInt(e.target.value))}
                        >
                          {TAX_SLABS.map(t => <option key={t} value={t}>{t}%</option>)}
                        </select>
                      </td>
                      <td className="td text-right font-semibold">{formatCurrency(lineTotal)}</td>
                      <td className="td">
                        <button className="btn-icon p-1 text-red-400 hover:text-red-600" onClick={() => removeCartItem(idx)}>
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Subtotal bar */}
        {cartItems.length > 0 && (
          <div className="card px-4 py-3 flex items-center justify-between">
            <div className="flex gap-6 text-sm">
              <div><span className="text-slate-400">Subtotal: </span><span className="font-medium">{formatCurrency(subtotal)}</span></div>
              <div><span className="text-slate-400">Tax: </span><span className="font-medium">{formatCurrency(totalTax)}</span></div>
              {discountAmt > 0 && <div><span className="text-slate-400">Discount: </span><span className="font-medium text-emerald-600">-{formatCurrency(discountAmt)}</span></div>}
            </div>
            <div className="text-lg font-bold text-slate-900">Total: {formatCurrency(grandTotal)}</div>
          </div>
        )}
      </div>

      {/* Right: Customer + Payment (40%) */}
      <div className="flex-[2] flex flex-col gap-4 min-h-0 overflow-y-auto">
        {/* Customer */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-800">Customer</h3>
            <label className="flex items-center gap-2 text-sm text-slate-500 cursor-pointer">
              <input type="checkbox" className="rounded" checked={walkIn} onChange={(e) => { setWalkIn(e.target.checked); if (e.target.checked) setCustomer(null); }} />
              Walk-in
            </label>
          </div>

          {!walkIn && (
            <>
              {customer ? (
                <div className="rounded-lg bg-primary-50 border border-primary-200 p-3 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-primary-900">{customer.name}</p>
                    <p className="text-xs text-primary-600">{customer.phone} • {customer.loyalty_points} pts</p>
                    {parseFloat(customer.credit_balance) > 0 && (
                      <p className="text-xs text-amber-600">Outstanding: {formatCurrency(customer.credit_balance)}</p>
                    )}
                  </div>
                  <button className="btn-icon" onClick={() => setCustomer(null)}><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <div className="relative">
                  <input
                    className="input"
                    placeholder="Search by name or phone…"
                    value={customerQuery}
                    onChange={(e) => { setCustomerQuery(e.target.value); setShowCustomerDropdown(true); }}
                    onBlur={() => setTimeout(() => setShowCustomerDropdown(false), 150)}
                  />
                  {showCustomerDropdown && customerResults.length > 0 && (
                    <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-xl max-h-48 overflow-y-auto">
                      {customerResults.map((c) => (
                        <button key={c.id} className="w-full px-4 py-2.5 text-left hover:bg-slate-50 border-b border-slate-50 last:border-0" onMouseDown={() => { setCustomer(c); setCustomerQuery(""); setWalkIn(false); }}>
                          <p className="font-medium text-sm">{c.name}</p>
                          <p className="text-xs text-slate-400">{c.phone}</p>
                        </button>
                      ))}
                    </div>
                  )}
                  <button className="mt-2 flex items-center gap-1 text-xs text-primary-600 hover:underline" onClick={() => setShowAddCustomer(true)}>
                    <UserPlus className="h-3 w-3" /> Add new customer
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Invoice discount */}
        <div className="card p-4">
          <label className="label">Invoice Discount %</label>
          <input
            className="input"
            type="number"
            min="0"
            max="100"
            value={invoiceDiscount}
            onChange={(e) => setInvoiceDiscount(parseFloat(e.target.value) || 0)}
          />
        </div>

        {/* Payment */}
        <div className="card p-4 flex-1">
          <h3 className="font-semibold text-slate-800 mb-3">Payment</h3>

          {/* Mode buttons */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {PAYMENT_MODES.map((m) => (
              <button
                key={m}
                onClick={() => setPaymentMode(m)}
                className={`py-2 rounded-xl text-xs font-semibold border-2 transition-colors ${paymentMode === m ? MODE_COLORS[m] : "border-slate-200 text-slate-500 hover:border-slate-300"}`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div>
              <label className="label">Amount Received (₹)</label>
              <input
                className="input text-lg font-semibold"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
              />
            </div>

            {/* Summary */}
            <div className="rounded-xl bg-slate-50 p-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Grand Total</span><span className="font-semibold">{formatCurrency(grandTotal)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Received</span><span className="font-semibold text-emerald-600">{formatCurrency(received)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1.5">
                <span className="font-semibold text-slate-700">Balance Due</span>
                <span className={`font-bold ${balanceDue > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                  {formatCurrency(Math.max(balanceDue, 0))}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="card p-4">
          <label className="label">Notes</label>
          <textarea className="input resize-none" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        {/* Submit */}
        <button
          className="btn-primary w-full py-4 text-lg justify-center"
          onClick={handleSubmit}
          disabled={createInvoice.isPending || cartItems.length === 0}
        >
          {createInvoice.isPending ? "Creating Invoice…" : "🧾 Create Invoice"}
        </button>
      </div>

      {/* Add Customer Modal */}
      <Modal open={showAddCustomer} onClose={() => setShowAddCustomer(false)} title="Quick Add Customer" size="sm">
        <div className="space-y-4">
          <div><label className="label">Name *</label><input className="input" value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} /></div>
          <div><label className="label">Phone *</label><input className="input" type="tel" value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} /></div>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setShowAddCustomer(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleAddCustomer}>Add Customer</button>
          </div>
        </div>
      </Modal>

      {/* Invoice Success Modal */}
      <Modal open={!!successInvoice} onClose={resetForm} title="Invoice Created" size="sm">
        {successInvoice && (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-2 py-2">
              <CheckCircle className="h-12 w-12 text-emerald-500" />
              <p className="text-lg font-bold font-mono text-slate-900">{successInvoice.invoice_no}</p>
              <p className="text-sm text-slate-500">
                Grand Total: <span className="font-semibold text-slate-800">{formatCurrency(successInvoice.grand_total)}</span>
                {parseFloat(successInvoice.amount_due) > 0 && (
                  <span className="ml-2 text-amber-600">· Balance due: {formatCurrency(successInvoice.amount_due)}</span>
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                className="btn-secondary flex items-center justify-center gap-2 py-3"
                onClick={() => handleDownloadPdf(successInvoice)}
                disabled={pdfLoading}
              >
                <FileDown className="h-4 w-4" />
                {pdfLoading ? "Loading…" : "Download PDF"}
              </button>
              <button
                className="btn-secondary flex items-center justify-center gap-2 py-3"
                onClick={() => handlePrint(successInvoice)}
                disabled={pdfLoading}
              >
                <Printer className="h-4 w-4" />
                {pdfLoading ? "Loading…" : "Print"}
              </button>
            </div>

            <div className="flex gap-3">
              <button
                className="btn-ghost flex-1"
                onClick={resetForm}
              >
                New Invoice
              </button>
              <button
                className="btn-primary flex-1"
                onClick={() => navigate(`/billing/${successInvoice.id}`)}
              >
                View Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
