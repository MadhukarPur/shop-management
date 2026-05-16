import { useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../../api/client";
import { useAuthStore } from "../../store/authStore";

// ── Constants ────────────────────────────────────────────────────────────────

const BUSINESS_TYPES = [
  { key: "GARMENTS",    icon: "👕", label: "Garments & Fashion",      features: ["GST billing", "Size variants", "Fabric metering"] },
  { key: "RESTAURANT",  icon: "🍽️", label: "Restaurant & Food",       features: ["Table billing", "KOT", "Food GST 5%"] },
  { key: "PHARMACY",    icon: "💊", label: "Pharmacy & Medical",       features: ["Batch tracking", "Expiry alerts", "Drug GST"] },
  { key: "GROCERY",     icon: "🛒", label: "Grocery & General",        features: ["Weight units", "Low-stock alerts", "Udhaar"] },
  { key: "ELECTRONICS", icon: "📱", label: "Electronics & Appliances", features: ["Serial numbers", "Warranty", "GST 18%"] },
  { key: "SALON",       icon: "✂️", label: "Salon & Beauty",           features: ["Service billing", "Staff commissions", "Loyalty"] },
  { key: "HARDWARE",    icon: "🔧", label: "Hardware & Tools",         features: ["Bulk units", "Suppliers", "Purchase orders"] },
  { key: "FOOTWEAR",    icon: "👟", label: "Footwear & Accessories",   features: ["Size variants", "Brand catalog", "GST 12%"] },
];

const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi",   native: "हिंदी" },
  { code: "ta", label: "Tamil",   native: "தமிழ்" },
];

const INDIAN_STATES = [
  ["AN", "Andaman & Nicobar Islands"], ["AP", "Andhra Pradesh"], ["AR", "Arunachal Pradesh"],
  ["AS", "Assam"], ["BR", "Bihar"], ["CH", "Chandigarh"], ["CG", "Chhattisgarh"],
  ["DN", "Dadra & Nagar Haveli"], ["DD", "Daman & Diu"], ["DL", "Delhi"],
  ["GA", "Goa"], ["GJ", "Gujarat"], ["HR", "Haryana"], ["HP", "Himachal Pradesh"],
  ["JK", "Jammu & Kashmir"], ["JH", "Jharkhand"], ["KA", "Karnataka"], ["KL", "Kerala"],
  ["LA", "Ladakh"], ["LD", "Lakshadweep"], ["MP", "Madhya Pradesh"], ["MH", "Maharashtra"],
  ["MN", "Manipur"], ["ML", "Meghalaya"], ["MZ", "Mizoram"], ["NL", "Nagaland"],
  ["OD", "Odisha"], ["PY", "Puducherry"], ["PB", "Punjab"], ["RJ", "Rajasthan"],
  ["SK", "Sikkim"], ["TN", "Tamil Nadu"], ["TS", "Telangana"], ["TR", "Tripura"],
  ["UP", "Uttar Pradesh"], ["UK", "Uttarakhand"], ["WB", "West Bengal"],
];

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

// ── Step components ──────────────────────────────────────────────────────────

function Step1({ lang, setLang, onNext }) {
  return (
    <div className="text-center">
      <div className="text-6xl mb-4">🏪</div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome to Shop Management</h2>
      <p className="text-gray-500 mb-8">Let's set up your shop in a few easy steps.</p>

      <div className="mb-8">
        <p className="text-sm font-semibold text-gray-600 mb-3">Choose your language</p>
        <div className="flex justify-center gap-3">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              className={`px-5 py-2.5 rounded-xl border-2 font-medium text-sm transition-all ${
                lang === l.code
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {l.native}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={onNext}
        className="px-8 py-2.5 rounded-xl font-semibold bg-blue-600 text-white hover:bg-blue-700 transition"
      >
        Get Started →
      </button>
    </div>
  );
}

function Step2({ bizType, setBizType, onNext, onBack }) {
  return (
    <div>
      <h2 className="text-xl font-bold text-gray-800 mb-1">What type of shop do you run?</h2>
      <p className="text-gray-500 text-sm mb-5">We'll customise the app for your business.</p>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {BUSINESS_TYPES.map((bt) => (
          <button
            key={bt.key}
            onClick={() => setBizType(bt.key)}
            className={`flex flex-col items-start gap-1 rounded-xl p-4 border-2 text-left transition-all ${
              bizType === bt.key
                ? "border-blue-600 bg-blue-50"
                : "border-gray-200 hover:border-gray-300 bg-white"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-2xl">{bt.icon}</span>
              <span className="font-semibold text-sm text-gray-800">{bt.label}</span>
            </div>
            <div className="flex flex-wrap gap-1 mt-1">
              {bt.features.map((f) => (
                <span key={f} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{f}</span>
              ))}
            </div>
          </button>
        ))}
      </div>

      <div className="flex justify-between">
        <button onClick={onBack} className="px-5 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-medium">
          ← Back
        </button>
        <button
          onClick={onNext}
          disabled={!bizType}
          className="px-8 py-2.5 rounded-xl font-semibold bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Continue →
        </button>
      </div>
    </div>
  );
}

function Step3({ form, setForm, errors, onNext, onBack }) {
  const set = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  const fieldCls = (field) =>
    `input ${errors[field] ? "border-red-400 focus:border-red-400 focus:ring-red-400" : ""}`;

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-800 mb-1">Shop Details</h2>
      <p className="text-gray-500 text-sm mb-5">This appears on your invoices and reports.</p>

      <div className="space-y-3">
        <div>
          <label className="label">Shop Name <span className="text-red-500">*</span></label>
          <input className={fieldCls("shopName")} maxLength={40} value={form.shopName} onChange={set("shopName")} placeholder="e.g. Ramraj Textiles" />
          {errors.shopName && <p className="text-xs text-red-500 mt-0.5">{errors.shopName}</p>}
          <p className="text-xs text-gray-400 mt-0.5 text-right">{form.shopName.length}/40</p>
        </div>

        <div>
          <label className="label">Address</label>
          <textarea className="input resize-none" rows={2} maxLength={100} value={form.shopAddress} onChange={set("shopAddress")} placeholder="Full address" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Phone <span className="text-red-500">*</span></label>
            <input className={fieldCls("shopPhone")} maxLength={10} value={form.shopPhone} onChange={set("shopPhone")} placeholder="10-digit mobile" />
            {errors.shopPhone && <p className="text-xs text-red-500 mt-0.5">{errors.shopPhone}</p>}
          </div>
          <div>
            <label className="label">State <span className="text-red-500">*</span></label>
            <select className="input" value={form.shopState} onChange={set("shopState")}>
              <option value="">Select state</option>
              {INDIAN_STATES.map(([code, name]) => (
                <option key={code} value={name}>{name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">GSTIN <span className="text-gray-400 font-normal text-xs">(optional)</span></label>
          <input className={fieldCls("shopGstin")} maxLength={15} value={form.shopGstin} onChange={set("shopGstin")} placeholder="22AAAAA0000A1Z5" style={{ fontFamily: "monospace" }} />
          {errors.shopGstin && <p className="text-xs text-red-500 mt-0.5">{errors.shopGstin}</p>}
        </div>
      </div>

      <div className="flex justify-between mt-6">
        <button onClick={onBack} className="px-5 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-medium">
          ← Back
        </button>
        <button onClick={onNext} className="px-8 py-2.5 rounded-xl font-semibold bg-blue-600 text-white hover:bg-blue-700 transition">
          Continue →
        </button>
      </div>
    </div>
  );
}

function Step4({ pin, setPin, pin2, setPin2, pinError, onBack, onFinish, loading }) {
  const handleKey = (field, val, setter) => (key) => {
    if (key === "C") { setter(""); return; }
    if (key === "⌫") { setter((p) => p.slice(0, -1)); return; }
    if (val.length < 4) setter((p) => p + key);
  };

  const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-800 mb-1">Set Admin PIN</h2>
      <p className="text-gray-500 text-sm mb-6">
        This PIN is for the <strong>admin</strong> account (username: <code className="bg-gray-100 px-1 rounded">admin</code>).
      </p>

      <div className="grid grid-cols-2 gap-6 mb-6">
        {[
          { label: "New PIN", val: pin, setter: setPin },
          { label: "Confirm PIN", val: pin2, setter: setPin2 },
        ].map(({ label, val, setter }) => (
          <div key={label}>
            <p className="text-sm font-medium text-gray-600 mb-2 text-center">{label}</p>
            <div className="flex justify-center gap-3 mb-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`pin-dot ${i < val.length ? "filled" : ""}`} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {KEYS.map((key) => (
                <button
                  key={key}
                  onClick={() => handleKey(label, val, setter)(key)}
                  className={`h-11 rounded-lg text-base font-bold transition-all active:scale-95 ${
                    key === "C"
                      ? "bg-red-100 text-red-600 hover:bg-red-200"
                      : key === "⌫"
                      ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      : "bg-blue-50 text-blue-900 hover:bg-blue-100"
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {pinError && (
        <p className="text-center text-red-500 text-sm font-medium mb-4">{pinError}</p>
      )}

      <div className="flex justify-between">
        <button onClick={onBack} className="px-5 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-medium">
          ← Back
        </button>
        <button
          onClick={onFinish}
          disabled={loading}
          className="px-8 py-2.5 rounded-xl font-semibold bg-green-600 text-white hover:bg-green-700 transition disabled:opacity-50"
        >
          {loading ? "Setting up…" : "🚀 Launch Shop"}
        </button>
      </div>
    </div>
  );
}

// ── Main wizard ──────────────────────────────────────────────────────────────

export default function Register() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [step, setStep] = useState(1);
  const [lang, setLang] = useState("en");
  const [bizType, setBizType] = useState("");
  const [form, setForm] = useState({ shopName: "", shopAddress: "", shopPhone: "", shopGstin: "", shopState: "Maharashtra" });
  const [formErrors, setFormErrors] = useState({});
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [pinError, setPinError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateStep3 = () => {
    const errs = {};
    if (!form.shopName.trim()) errs.shopName = "Shop name is required";
    if (form.shopPhone && !/^[6-9]\d{9}$/.test(form.shopPhone)) errs.shopPhone = "Enter a valid 10-digit Indian mobile number";
    if (form.shopGstin && !GSTIN_RE.test(form.shopGstin.toUpperCase())) errs.shopGstin = "Invalid GSTIN format";
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleStep3Next = () => {
    if (validateStep3()) setStep(4);
  };

  const handleFinish = async () => {
    if (pin.length !== 4) { setPinError("PIN must be 4 digits"); return; }
    if (pin !== pin2) { setPinError("PINs do not match"); return; }
    setPinError("");
    setLoading(true);

    try {
      // 1. Update admin PIN — log in first with default PIN to get a token
      const loginRes = await client.post("/auth/pin-login", { username: "admin", pin: "1234" });
      const token = loginRes.data.access_token;

      // 2. Save shop settings
      await client.put(
        "/settings/bulk",
        {
          shop_name: form.shopName.trim(),
          shop_address: form.shopAddress.trim(),
          shop_phone: form.shopPhone.trim(),
          shop_gstin: form.shopGstin.trim().toUpperCase(),
          shop_state: form.shopState,
          business_type: bizType,
          language: lang,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 3. Update admin PIN if different from default
      const adminId = loginRes.data.staff.id;
      if (pin !== "1234") {
        await client.post(
          `/staff/${adminId}/reset-pin`,
          { pin },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      // 4. Sign in with (potentially new) PIN
      const finalRes = await client.post("/auth/pin-login", { username: "admin", pin });
      setAuth(finalRes.data.access_token, finalRes.data.staff);
      navigate("/");
    } catch {
      // Fallback: if default PIN doesn't work, still try to save settings after login
      setPinError("Setup failed. If the admin PIN was already changed, please log in manually.");
    } finally {
      setLoading(false);
    }
  };

  const STEP_LABELS = ["Welcome", "Business Type", "Shop Details", "Admin PIN"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all flex-shrink-0 ${
                  s < step
                    ? "bg-blue-600 text-white"
                    : s === step
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {s < step ? "✓" : s}
              </div>
              {!STEP_LABELS[s] || s < 4 ? (
                <div className={`flex-1 h-1 rounded transition-colors ${s < step ? "bg-blue-600" : "bg-gray-100"}`} />
              ) : null}
            </div>
          ))}
        </div>

        <div className="min-h-72">
          {step === 1 && <Step1 lang={lang} setLang={setLang} onNext={() => setStep(2)} />}
          {step === 2 && (
            <Step2
              bizType={bizType}
              setBizType={setBizType}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}
          {step === 3 && (
            <Step3
              form={form}
              setForm={setForm}
              errors={formErrors}
              onNext={handleStep3Next}
              onBack={() => setStep(2)}
            />
          )}
          {step === 4 && (
            <Step4
              pin={pin}
              setPin={setPin}
              pin2={pin2}
              setPin2={setPin2}
              pinError={pinError}
              onBack={() => setStep(3)}
              onFinish={handleFinish}
              loading={loading}
            />
          )}
        </div>
      </div>
    </div>
  );
}
