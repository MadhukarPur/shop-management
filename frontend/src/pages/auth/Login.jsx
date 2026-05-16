import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Store } from "lucide-react";
import client from "../../api/client";
import { useAuthStore } from "../../store/authStore";
import { useToastStore } from "../../store/toastStore";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];

export default function Login() {
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [shopName, setShopName] = useState("Shop Management");
  const { setAuth } = useAuthStore();
  const { showToast } = useToastStore();
  const navigate = useNavigate();

  useEffect(() => {
    client.get("/settings/public").then((r) => {
      if (r.data?.shop_name) setShopName(r.data.shop_name);
    }).catch(() => {});
  }, []);

  const handleKey = (key) => {
    if (key === "C") { setPin(""); return; }
    if (key === "⌫") { setPin((p) => p.slice(0, -1)); return; }
    if (pin.length < 4) setPin((p) => p + key);
  };

  const handleSubmit = async () => {
    if (!username.trim()) { showToast("Enter your username", "warning"); return; }
    if (pin.length !== 4) { showToast("PIN must be 4 digits", "warning"); return; }
    setLoading(true);
    try {
      const res = await client.post("/auth/pin-login", { username: username.trim(), pin });
      setAuth(res.data.access_token, res.data.staff);
      navigate("/");
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.detail || "Invalid credentials";
      showToast(typeof msg === "string" ? msg : "Login failed", "error");
      setPin("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-96">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-900 rounded-full mx-auto mb-3 flex items-center justify-center">
            <Store className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-blue-900">{shopName}</h1>
          <p className="text-gray-500 text-xs mt-0.5">Powered by Shop Management</p>
          <p className="text-gray-400 text-sm mt-2">Enter your username and 4-digit PIN</p>
        </div>

        {/* Username */}
        <div className="mb-4">
          <input
            className="input text-center"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && pin.length === 4 && handleSubmit()}
            autoFocus
          />
        </div>

        {/* PIN dots */}
        <div className="flex justify-center gap-4 mb-5 py-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`pin-dot ${i < pin.length ? "filled" : ""}`} />
          ))}
        </div>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto mb-5">
          {KEYS.map((key) => (
            <button
              key={key}
              onClick={() => handleKey(key)}
              className={`h-14 rounded-xl text-xl font-bold transition-all active:scale-95 ${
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

        <button
          className="btn-primary w-full justify-center py-3 text-base"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? "Signing in…" : "Sign In"}
        </button>

        <p className="text-center text-xs text-gray-400 mt-4">
          First time?{" "}
          <Link to="/register" className="text-blue-600 hover:underline font-medium">
            Set up your shop
          </Link>
        </p>
      </div>
    </div>
  );
}
