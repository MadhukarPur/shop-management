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

// ── Step 5: Seeding progress ─────────────────────────────────────────────────

const BIZ_META = {
  GARMENTS:    { icon: "👕", color: "from-indigo-500 to-blue-600",   things: ["fabrics","kurtis","sarees","customers","suppliers","invoices"] },
  RESTAURANT:  { icon: "🍽️", color: "from-orange-500 to-red-500",    things: ["menu items","daily specials","customers","suppliers","orders"] },
  PHARMACY:    { icon: "💊", color: "from-green-500 to-teal-600",    things: ["medicines","OTC products","customers","suppliers","invoices"] },
  GROCERY:     { icon: "🛒", color: "from-emerald-500 to-green-600", things: ["staples","household items","customers","suppliers","bills"] },
  ELECTRONICS: { icon: "📱", color: "from-blue-500 to-cyan-600",     things: ["mobiles","accessories","customers","suppliers","invoices"] },
  SALON:       { icon: "✂️", color: "from-purple-500 to-pink-600",   things: ["services","products","clients","suppliers","billing history"] },
  HARDWARE:    { icon: "🔧", color: "from-orange-600 to-amber-600",  things: ["tools","materials","customers","suppliers","purchase orders"] },
  FOOTWEAR:    { icon: "👟", color: "from-indigo-500 to-violet-600", things: ["shoes","sandals","customers","suppliers","sale records"] },
};

// phase: "loading" | "done" | "error"
function StepSeed({ bizType, phase, seedResult, seedError, onGoToDashboard }) {
  const meta = BIZ_META[bizType] || BIZ_META.GARMENTS;

  return (
    <div className="text-center py-4">
      {/* Icon */}
      <div className={`relative mx-auto mb-6 h-24 w-24 rounded-3xl bg-gradient-to-br ${meta.color} flex items-center justify-center shadow-xl`}>
        <span className="text-5xl">{meta.icon}</span>
        {phase === "loading" && (
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-50" />
            <span className="relative inline-flex h-6 w-6 rounded-full bg-white/80 items-center justify-center">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            </span>
          </span>
        )}
      </div>

      {phase === "done" && seedResult && (
        <>
          <h2 className="text-2xl font-extrabold text-gray-800 mb-2">Your shop is ready! 🎉</h2>
          <p className="text-gray-500 text-sm mb-6">
            Loaded <strong>{seedResult.items} products</strong>, <strong>{seedResult.customers} customers</strong>,{" "}
            <strong>{seedResult.suppliers} suppliers</strong> and <strong>{seedResult.invoices} invoices</strong> — tailored for your{" "}
            {BUSINESS_TYPES.find(b => b.key === bizType)?.label || bizType} business.
          </p>
          <div className="grid grid-cols-4 gap-3 mb-6">
            {[
              { label: "Products",  val: seedResult.items,     icon: "📦" },
              { label: "Customers", val: seedResult.customers, icon: "👥" },
              { label: "Suppliers", val: seedResult.suppliers, icon: "🏭" },
              { label: "Invoices",  val: seedResult.invoices,  icon: "🧾" },
            ].map(({ label, val, icon }) => (
              <div key={label} className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                <div className="text-xl mb-1">{icon}</div>
                <div className="text-lg font-bold text-gray-800">{val}</div>
                <div className="text-xs text-gray-400">{label}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400">Taking you to your dashboard…</p>
        </>
      )}

      {phase === "error" && (
        <>
          <h2 className="text-2xl font-extrabold text-gray-800 mb-2">Almost there!</h2>
          <p className="text-gray-500 text-sm mb-6">
            {seedError || "Sample data couldn't be loaded, but your shop is ready to use."}
          </p>
          <button
            onClick={onGoToDashboard}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 text-sm font-bold text-white hover:bg-blue-700 transition-colors shadow-md"
          >
            Open My Shop →
          </button>
        </>
      )}

      {phase === "loading" && (
        <>
          <h2 className="text-2xl font-extrabold text-gray-800 mb-2">Personalising your shop…</h2>
          <p className="text-gray-500 text-sm mb-8">
            Loading realistic {BUSINESS_TYPES.find(b => b.key === bizType)?.label || bizType} data so your dashboard looks live from day one.
          </p>
          <div className="space-y-2 text-left max-w-xs mx-auto">
            {meta.things.map((thing, i) => (
              <div key={thing} className="flex items-center gap-3">
                <span className={`h-5 w-5 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${
                  i === 0 ? "bg-blue-600 text-white animate-pulse" : "bg-gray-100 text-gray-400"
                }`}>
                  {i === 0 ? "⟳" : i + 1}
                </span>
                <span className={`text-sm ${i === 0 ? "text-gray-800 font-semibold" : "text-gray-400"}`}>
                  Loading {thing}…
                </span>
              </div>
            ))}
          </div>
        </>
      )}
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

  // Step-5 state: "loading" | "done" | "error"
  const [seedPhase, setSeedPhase] = useState("loading");
  const [seedResult, setSeedResult] = useState(null);
  const [seedError, setSeedError] = useState(null);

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
    if (pin !== pin2)      { setPinError("PINs do not match");    return; }
    setPinError("");
    setLoading(true);

    try {
      // 1. Login — try the default PIN first.
      //    If that fails (PIN was already changed in a previous attempt),
      //    fall back to the user's entered PIN so retries never get stuck.
      let loginRes;
      try {
        loginRes = await client.post("/auth/pin-login", { username: "admin", pin: "1234" });
      } catch {
        loginRes = await client.post("/auth/pin-login", { username: "admin", pin });
      }
      const token = loginRes.data.access_token;
      const adminId = loginRes.data.staff.id;

      // 2. Save shop settings
      await client.put(
        "/settings/bulk",
        {
          shop_name:     form.shopName.trim(),
          shop_address:  form.shopAddress.trim(),
          shop_phone:    form.shopPhone.trim(),
          shop_gstin:    form.shopGstin.trim().toUpperCase(),
          shop_state:    form.shopState,
          business_type: bizType,
          language:      lang,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 3. Set admin PIN (always — idempotent if unchanged)
      await client.post(
        `/staff/${adminId}/reset-pin`,
        { pin },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 4. Login with the (possibly new) PIN to get a fresh token
      const finalRes = await client.post("/auth/pin-login", { username: "admin", pin });
      const finalToken = finalRes.data.access_token;

      // 5. Store auth — user is now logged in regardless of what happens next
      setAuth(finalToken, finalRes.data.staff);

      // 6. Switch to the seeding progress screen
      setSeedPhase("loading");
      setSeedResult(null);
      setSeedError(null);
      setStep(5);

      // 7. Seed sample data — failure here is non-fatal; user is already authenticated
      try {
        const seedRes = await client.post(
          "/setup/seed-sample-data",
          { business_type: bizType },
          { headers: { Authorization: `Bearer ${finalToken}` } }
        );
        setSeedResult(seedRes.data.seeded);
        setSeedPhase("done");
        // Brief pause so the user sees the success tiles, then navigate
        await new Promise(r => setTimeout(r, 2000));
        navigate("/");
      } catch (seedErr) {
        // Sample data failed — but the user IS authenticated, so let them proceed
        const msg = seedErr?.response?.data?.message || seedErr?.response?.data?.detail;
        setSeedError(typeof msg === "string" ? msg : "Sample data couldn't be loaded. Your shop is ready to use!");
        setSeedPhase("error");
      }

    } catch (err) {
      // Auth/settings failed — stay on step 4 with an error message
      const detail = err?.response?.data?.message || err?.response?.data?.detail;
      setPinError(
        typeof detail === "string"
          ? detail
          : "Connection failed. Make sure the server is running and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const STEP_LABELS = ["Welcome", "Business Type", "Shop Details", "Admin PIN"];

  // Step 5 — full-screen seeding progress (no wizard chrome)
  if (step === 5) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <StepSeed
            bizType={bizType}
            phase={seedPhase}
            seedResult={seedResult}
            seedError={seedError}
            onGoToDashboard={() => navigate("/")}
          />
        </div>
      </div>
    );
  }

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
