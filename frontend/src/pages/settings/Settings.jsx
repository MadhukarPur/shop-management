import { useState, useEffect } from "react";
import { useSettings, useBulkUpsertSettings } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { useThemeStore, THEMES } from "../../store/themeStore";
import { PageSpinner } from "../../components/ui/Spinner";

const TABS = ["Shop Profile", "Invoice & Terms", "Loyalty & Credit", "Appearance"];

const THEME_LABELS = {
  indigo: "Indigo", blue: "Blue", green: "Green",
  orange: "Orange", purple: "Purple", red: "Red",
};
const THEME_PREVIEW = {
  indigo: "#6366f1", blue: "#3b82f6", green: "#22c55e",
  orange: "#f97316", purple: "#a855f7", red: "#ef4444",
};

const INDIAN_STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh",
  "Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka",
  "Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram",
  "Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana",
  "Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Andaman and Nicobar Islands","Chandigarh","Dadra & Nagar Haveli and Daman & Diu",
  "Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry",
];

export default function Settings() {
  const [tab, setTab] = useState("Shop Profile");
  const { data: settings, isLoading } = useSettings();
  const bulkUpsert = useBulkUpsertSettings();
  const { showToast } = useToastStore();
  const { theme, setTheme } = useThemeStore();

  const [shopProfile, setShopProfile] = useState({});
  const [invoiceSettings, setInvoiceSettings] = useState({});
  const [loyaltySettings, setLoyaltySettings] = useState({});

  useEffect(() => {
    if (!settings) return;
    setShopProfile({
      shop_name:        settings.shop_name        || "",
      shop_address:     settings.shop_address     || "",
      shop_phone:       settings.shop_phone       || "",
      shop_gstin:       settings.shop_gstin       || "",
      shop_cin:         settings.shop_cin         || "",
      shop_email:       settings.shop_email       || "",
      shop_state:       settings.shop_state       || "",
      currency_symbol:  settings.currency_symbol  || "₹",
    });
    setInvoiceSettings({
      invoice_prefix:       settings.invoice_prefix       || "INV",
      invoice_next_number:  settings.invoice_next_number  || "1",
      receipt_footer:       settings.receipt_footer       || "",
      terms_and_conditions: settings.terms_and_conditions || "",
    });
    setLoyaltySettings({
      loyalty_rate:    settings.loyalty_rate    || "1",
      udhaar_due_days: settings.udhaar_due_days || "30",
    });
  }, [settings]);

  if (isLoading) return <PageSpinner />;

  const handleSave = async (data) => {
    try {
      await bulkUpsert.mutateAsync(data);
      showToast("Settings saved", "success");
    } catch {
      showToast("Failed to save settings", "error");
    }
  };

  const Field = ({ label, hint, children }) => (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
    </div>
  );

  return (
    <div className="max-w-3xl">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-slate-200 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${
              tab === t
                ? "border-primary-600 text-primary-700"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Shop Profile ─────────────────────────────────────────────── */}
      {tab === "Shop Profile" && (
        <div className="card p-6 space-y-5">
          <h3 className="font-semibold text-slate-800">Shop Information</h3>
          <p className="text-xs text-slate-400 -mt-2">
            This information appears on every printed invoice and receipt.
          </p>

          <Field label="Shop Name">
            <input
              className="input"
              value={shopProfile.shop_name || ""}
              onChange={(e) => setShopProfile((p) => ({ ...p, shop_name: e.target.value }))}
            />
          </Field>

          <Field label="Address" hint="Printed on all invoices — include street, city, PIN.">
            <textarea
              className="input resize-none"
              rows={3}
              value={shopProfile.shop_address || ""}
              onChange={(e) => setShopProfile((p) => ({ ...p, shop_address: e.target.value }))}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Phone">
              <input
                className="input"
                value={shopProfile.shop_phone || ""}
                onChange={(e) => setShopProfile((p) => ({ ...p, shop_phone: e.target.value }))}
              />
            </Field>
            <Field label="Email">
              <input
                className="input"
                type="email"
                value={shopProfile.shop_email || ""}
                onChange={(e) => setShopProfile((p) => ({ ...p, shop_email: e.target.value }))}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="GSTIN" hint="15-character GST Identification Number">
              <input
                className="input font-mono uppercase"
                maxLength={15}
                value={shopProfile.shop_gstin || ""}
                onChange={(e) => setShopProfile((p) => ({ ...p, shop_gstin: e.target.value.toUpperCase() }))}
              />
            </Field>
            <Field label="CIN" hint="Corporate Identity Number (optional)">
              <input
                className="input font-mono uppercase"
                value={shopProfile.shop_cin || ""}
                onChange={(e) => setShopProfile((p) => ({ ...p, shop_cin: e.target.value.toUpperCase() }))}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="State (for GST)">
              <select
                className="input"
                value={shopProfile.shop_state || ""}
                onChange={(e) => setShopProfile((p) => ({ ...p, shop_state: e.target.value }))}
              >
                <option value="">Select state…</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Currency Symbol">
              <input
                className="input"
                value={shopProfile.currency_symbol || "₹"}
                onChange={(e) => setShopProfile((p) => ({ ...p, currency_symbol: e.target.value }))}
              />
            </Field>
          </div>

          <div className="flex justify-end">
            <button
              className="btn-primary"
              onClick={() => handleSave(shopProfile)}
              disabled={bulkUpsert.isPending}
            >
              {bulkUpsert.isPending ? "Saving…" : "Save Profile"}
            </button>
          </div>
        </div>
      )}

      {/* ── Invoice & Terms ──────────────────────────────────────────── */}
      {tab === "Invoice & Terms" && (
        <div className="card p-6 space-y-5">
          <h3 className="font-semibold text-slate-800">Invoice Settings</h3>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Invoice Prefix" hint="e.g. INV, BILL, RRT">
              <input
                className="input font-mono"
                value={invoiceSettings.invoice_prefix || ""}
                onChange={(e) => setInvoiceSettings((p) => ({ ...p, invoice_prefix: e.target.value }))}
              />
            </Field>
            <Field label="Next Invoice Number">
              <input
                className="input"
                type="number"
                min={1}
                value={invoiceSettings.invoice_next_number || ""}
                onChange={(e) => setInvoiceSettings((p) => ({ ...p, invoice_next_number: e.target.value }))}
              />
            </Field>
          </div>

          <Field
            label="Receipt Footer"
            hint="Short message shown at the bottom of every receipt (e.g. thank you note)."
          >
            <textarea
              className="input resize-none"
              rows={3}
              value={invoiceSettings.receipt_footer || ""}
              onChange={(e) => setInvoiceSettings((p) => ({ ...p, receipt_footer: e.target.value }))}
            />
          </Field>

          <Field
            label="Terms & Conditions"
            hint="Printed on every invoice. Use one line per condition, starting with *."
          >
            <textarea
              className="input resize-none font-mono text-xs"
              rows={8}
              value={invoiceSettings.terms_and_conditions || ""}
              onChange={(e) =>
                setInvoiceSettings((p) => ({ ...p, terms_and_conditions: e.target.value }))
              }
            />
          </Field>

          {/* Live preview chip */}
          {invoiceSettings.terms_and_conditions && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-slate-500 mb-2">Preview</p>
              <div className="space-y-1">
                {invoiceSettings.terms_and_conditions.split("\n").map((line, i) =>
                  line.trim() ? (
                    <p key={i} className="text-xs text-slate-600">{line}</p>
                  ) : null
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              className="btn-primary"
              onClick={() => handleSave(invoiceSettings)}
              disabled={bulkUpsert.isPending}
            >
              {bulkUpsert.isPending ? "Saving…" : "Save Invoice Settings"}
            </button>
          </div>
        </div>
      )}

      {/* ── Loyalty & Credit ─────────────────────────────────────────── */}
      {tab === "Loyalty & Credit" && (
        <div className="card p-6 space-y-5">
          <h3 className="font-semibold text-slate-800">Loyalty & Credit Settings</h3>

          <Field
            label="Points Earned per ₹100 Spent"
            hint="e.g. 1 = 1 point per ₹100 spent"
          >
            <input
              className="input"
              type="number"
              min={0}
              value={loyaltySettings.loyalty_rate || ""}
              onChange={(e) => setLoyaltySettings((p) => ({ ...p, loyalty_rate: e.target.value }))}
            />
          </Field>

          <Field
            label="Udhaar Due Days"
            hint="Days after invoice date before udhaar is marked overdue."
          >
            <input
              className="input"
              type="number"
              min={1}
              value={loyaltySettings.udhaar_due_days || ""}
              onChange={(e) => setLoyaltySettings((p) => ({ ...p, udhaar_due_days: e.target.value }))}
            />
          </Field>

          <div className="flex justify-end">
            <button
              className="btn-primary"
              onClick={() => handleSave(loyaltySettings)}
              disabled={bulkUpsert.isPending}
            >
              {bulkUpsert.isPending ? "Saving…" : "Save Loyalty Settings"}
            </button>
          </div>
        </div>
      )}

      {/* ── Appearance ───────────────────────────────────────────────── */}
      {tab === "Appearance" && (
        <div className="card p-6">
          <h3 className="font-semibold text-slate-800 mb-1">Colour Theme</h3>
          <p className="text-sm text-slate-500 mb-6">
            Changes apply instantly across the entire app.
          </p>
          <div className="grid grid-cols-3 gap-4">
            {Object.entries(THEME_PREVIEW).map(([name, color]) => (
              <button
                key={name}
                onClick={() => setTheme(name)}
                className={`flex items-center gap-3 rounded-xl p-4 border-2 transition-all ${
                  theme === name
                    ? "border-slate-900 shadow-md"
                    : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <div
                  className="h-8 w-8 rounded-full shadow-sm flex-shrink-0"
                  style={{ backgroundColor: color }}
                />
                <div className="text-left">
                  <p className="text-sm font-medium">{THEME_LABELS[name]}</p>
                  {theme === name && <p className="text-xs text-slate-400">Active</p>}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
