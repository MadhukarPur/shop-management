import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag, BarChart2, FileText, Users, Package, TrendingUp,
  Shield, Lock, CheckCircle, ChevronRight, Menu, X, Star,
  Zap, Globe, Bell, Layers, PieChart, ArrowRight, Receipt,
  Warehouse, ClipboardList, CreditCard, IndianRupee
} from "lucide-react";

/* ─── Smooth-scroll helper ────────────────────────────────────────────── */
function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

/* ─── Nav ─────────────────────────────────────────────────────────────── */
function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const navLinks = [
    { label: "Features", id: "features" },
    { label: "Preview",  id: "preview"  },
    { label: "Pricing",  id: "pricing"  },
    { label: "Security", id: "security" },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? "bg-white/95 shadow-sm backdrop-blur-sm border-b border-slate-100" : "bg-transparent"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md">
              <ShoppingBag className="h-5 w-5 text-white" />
            </div>
            <span className={`text-lg font-bold tracking-tight ${scrolled ? "text-slate-900" : "text-white"}`}>
              ShopOS
            </span>
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map(({ label, id }) => (
              <button
                key={id}
                onClick={() => scrollTo(id)}
                className={`text-sm font-medium transition-colors hover:text-blue-500 ${
                  scrolled ? "text-slate-600" : "text-white/80"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              className={`text-sm font-medium transition-colors hover:text-blue-500 ${
                scrolled ? "text-slate-700" : "text-white/80"
              }`}
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
            >
              Get Started <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Mobile burger */}
          <button
            className={`md:hidden p-2 rounded-lg ${scrolled ? "text-slate-700" : "text-white"}`}
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-white border-t border-slate-100 shadow-lg">
          <div className="flex flex-col gap-1 px-4 py-3">
            {navLinks.map(({ label, id }) => (
              <button
                key={id}
                onClick={() => { scrollTo(id); setOpen(false); }}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {label}
              </button>
            ))}
            <hr className="my-2 border-slate-100" />
            <Link to="/login" className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg">
              Sign in
            </Link>
            <Link
              to="/register"
              className="mt-1 flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Get Started <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

/* ─── Hero ────────────────────────────────────────────────────────────── */
function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 pt-24 pb-24 md:pt-32 md:pb-32">
      {/* Grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      {/* Gradient orbs */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        {/* Badge */}
        <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-blue-300 uppercase mb-6">
          <Zap className="h-3 w-3" /> Built for Indian Retail
        </span>

        {/* Headline */}
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
          Run your shop
          <span className="block bg-gradient-to-r from-blue-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
            smarter, faster.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 sm:text-xl leading-relaxed">
          GST-ready billing, real-time inventory, udhaar tracking, and rich analytics — all in one platform tailored for garment, fabric & accessory stores.
        </p>

        {/* CTAs */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg hover:bg-blue-500 transition-all hover:shadow-blue-500/25 hover:shadow-xl"
          >
            Start for free <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            onClick={() => scrollTo("preview")}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-8 py-3.5 text-base font-semibold text-white hover:bg-white/15 transition-colors backdrop-blur-sm"
          >
            See live preview
          </button>
        </div>

        {/* Social proof */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-400">
          {[
            { icon: CheckCircle, text: "No credit card required" },
            { icon: Shield,       text: "JWT-secured & role-based" },
            { icon: Globe,        text: "GST-compliant reports" },
          ].map(({ icon: Icon, text }) => (
            <span key={text} className="flex items-center gap-1.5">
              <Icon className="h-4 w-4 text-blue-400" /> {text}
            </span>
          ))}
        </div>

        {/* Dashboard mock-card */}
        <div className="relative mt-16 mx-auto max-w-5xl">
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 shadow-2xl shadow-black/40 backdrop-blur-sm overflow-hidden">
            {/* Mock title bar */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-slate-900/60">
              <span className="h-3 w-3 rounded-full bg-red-500/80" />
              <span className="h-3 w-3 rounded-full bg-amber-500/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
              <span className="ml-4 text-xs text-slate-400 font-medium">ShopOS Dashboard</span>
            </div>
            {/* Mock stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4">
              {[
                { label: "Today's Sales",   value: "₹1,24,580", delta: "+12%",  color: "text-emerald-400" },
                { label: "Invoices",        value: "48",         delta: "+5",    color: "text-blue-400"    },
                { label: "Low Stock Items", value: "7",          delta: "alert", color: "text-amber-400"   },
                { label: "Udhaar Pending",  value: "₹38,200",   delta: "4 due", color: "text-violet-400"  },
              ].map(({ label, value, delta, color }) => (
                <div key={label} className="rounded-xl bg-slate-900/60 p-3 text-left">
                  <p className="text-xs text-slate-500 mb-1">{label}</p>
                  <p className={`text-lg font-bold ${color}`}>{value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{delta}</p>
                </div>
              ))}
            </div>
            {/* Mock chart bar */}
            <div className="px-4 pb-4">
              <div className="rounded-xl bg-slate-900/60 p-4">
                <p className="text-xs text-slate-500 mb-3">Weekly Revenue</p>
                <div className="flex items-end gap-2 h-20">
                  {[45, 62, 38, 80, 55, 91, 73].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-gradient-to-t from-blue-600 to-indigo-400 opacity-80"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
                <div className="flex justify-between mt-1">
                  {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => (
                    <span key={d} className="text-xs text-slate-600">{d}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Features ────────────────────────────────────────────────────────── */
const FEATURES = [
  {
    icon: Receipt,
    title: "GST-Ready Billing",
    desc: "Create invoices with real-time CGST/SGST & IGST breakdown, multi-mode payments (Cash, UPI, Card), and one-click PDF download.",
    tags: ["GSTR-1 compliant", "PDF invoices", "HSN codes"],
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Warehouse,
    title: "Smart Inventory",
    desc: "Manage items with HSN codes, size+colour variants, GST slabs, and atomic stock adjustments with a full audit trail.",
    tags: ["Low-stock alerts", "Variant support", "Audit log"],
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: ClipboardList,
    title: "Purchase Orders",
    desc: "Full DRAFT → SENT → RECEIVED lifecycle. Receiving a PO atomically updates every variant's stock — no manual tallying.",
    tags: ["Auto PO numbers", "Supplier CRM", "Stock sync"],
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: Users,
    title: "Customer & Udhaar",
    desc: "Customer profiles with loyalty points, udhaar (credit) tracking, and one-tap settlement — all linked to invoices.",
    tags: ["Loyalty rewards", "Credit ledger", "WhatsApp reminders"],
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: BarChart2,
    title: "Reports & Analytics",
    desc: "Dashboard, sales trends, GST GSTR-1 style report by HSN slab, Profit & Loss, and stock valuation — all in real-time.",
    tags: ["P&L report", "GST report", "Stock valuation"],
    color: "bg-amber-50 text-amber-600",
  },
  {
    icon: Bell,
    title: "Automated Alerts",
    desc: "Celery-powered background tasks: daily sales summaries, low-stock alerts at 8 AM, and auto shift-close at midnight.",
    tags: ["Email reports", "Celery tasks", "Scheduled jobs"],
    color: "bg-rose-50 text-rose-600",
  },
];

function Features() {
  return (
    <section id="features" className="py-24 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="inline-block rounded-full bg-blue-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-4">
            Everything you need
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Built for the shop floor, <br className="hidden sm:block" />
            <span className="text-blue-600">not the boardroom.</span>
          </h2>
          <p className="mt-4 text-lg text-slate-500 max-w-2xl mx-auto">
            Every feature was designed around real Indian retail workflows — from `/` key item search in billing to Celery-driven WhatsApp reminders.
          </p>
        </div>

        {/* Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc, tags, color }) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-100 bg-white p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200"
            >
              <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${color} mb-4`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">{title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed mb-4">{desc}</p>
              <div className="flex flex-wrap gap-1.5">
                {tags.map(tag => (
                  <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Live Preview ────────────────────────────────────────────────────── */
const PREVIEWS = [
  {
    id: "billing",
    label: "Billing",
    icon: Receipt,
    headline: "Keyboard-first invoice creation",
    sub: "Press / anywhere to search items instantly. Add lines, set qty, apply discounts — all without lifting your hands from the keyboard.",
    mockup: <BillingMockup />,
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: Package,
    headline: "Complete stock visibility",
    sub: "Track items with HSN codes, size/colour variants, reorder levels, and full adjustment history with reason codes.",
    mockup: <InventoryMockup />,
  },
  {
    id: "reports",
    label: "Reports",
    icon: PieChart,
    headline: "Actionable, real-time reports",
    sub: "From live dashboard charts to GSTR-1 ready GST reports — filter by date range, group by week or month, and export instantly.",
    mockup: <ReportsMockup />,
  },
  {
    id: "udhaar",
    label: "Udhaar",
    icon: CreditCard,
    headline: "Credit ledger at a glance",
    sub: "See every customer's outstanding balance, linked invoices, and settle debts in one click. Overdue entries highlighted automatically.",
    mockup: <UdhaarMockup />,
  },
];

function BillingMockup() {
  return (
    <div className="space-y-3 p-5">
      {/* Search bar */}
      <div className="flex items-center gap-2 rounded-lg border-2 border-blue-500 bg-blue-50 px-3 py-2">
        <span className="text-xs text-slate-400">Search item (press /)</span>
        <span className="ml-auto rounded bg-slate-200 px-1.5 py-0.5 text-xs text-slate-500 font-mono">/</span>
      </div>
      {/* Line items */}
      {[
        { name: "Blue Denim Fabric",  hsn: "5209",  qty: "3m",    rate: "₹320", gst: "5%",  total: "₹1,008" },
        { name: "Cotton Kurti (L)",   hsn: "6206",  qty: "2 pcs", rate: "₹850", gst: "12%", total: "₹1,904" },
        { name: "Embroidery Thread",  hsn: "5508",  qty: "5 rolls",rate: "₹60", gst: "12%", total: "₹336"   },
      ].map((item, i) => (
        <div key={i} className="grid grid-cols-6 gap-1 items-center text-xs">
          <span className="col-span-2 font-medium text-slate-800 truncate">{item.name}</span>
          <span className="text-slate-500 text-center">{item.qty}</span>
          <span className="text-slate-500 text-center">{item.rate}</span>
          <span className="text-center"><span className="rounded-full bg-blue-100 text-blue-700 px-1.5 py-0.5">{item.gst}</span></span>
          <span className="text-right font-semibold text-slate-900">{item.total}</span>
        </div>
      ))}
      <hr className="border-slate-200" />
      {/* Totals */}
      <div className="flex justify-between text-xs text-slate-600">
        <span>Subtotal</span><span>₹2,928</span>
      </div>
      <div className="flex justify-between text-xs text-slate-500">
        <span>CGST + SGST</span><span>₹220</span>
      </div>
      <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2 mt-1">
        <span>Total</span><span className="text-blue-600">₹3,148</span>
      </div>
      {/* Payment modes */}
      <div className="flex gap-2 pt-1">
        {["Cash","UPI","Card"].map((m, i) => (
          <span key={m} className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${i === 0 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>{m}</span>
        ))}
        <button className="ml-auto rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white">Print & Save</button>
      </div>
    </div>
  );
}

function InventoryMockup() {
  const items = [
    { name: "Raw Silk Saree", sku: "RSK-001", stock: 14, status: "OK",  price: "₹2,400" },
    { name: "Georgette Fabric", sku: "GEO-022", stock: 3, status: "LOW", price: "₹580"   },
    { name: "Linen Shirt (M)", sku: "LIN-045", stock: 0, status: "OUT", price: "₹1,100"  },
    { name: "Cotton Dupatta",  sku: "DUP-012", stock: 28, status: "OK",  price: "₹340"   },
  ];
  const badge = { OK: "bg-emerald-100 text-emerald-700", LOW: "bg-amber-100 text-amber-700", OUT: "bg-red-100 text-red-700" };
  return (
    <div className="p-4 space-y-2">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-slate-700">Stock Overview</span>
        <span className="rounded-full bg-amber-100 text-amber-700 text-xs px-2 py-0.5 font-medium">3 alerts</span>
      </div>
      <div className="grid grid-cols-4 gap-1 text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">
        <span className="col-span-2">Item</span><span className="text-center">Stock</span><span className="text-right">Status</span>
      </div>
      {items.map(({ name, sku, stock, status, price }) => (
        <div key={sku} className="grid grid-cols-4 gap-1 items-center rounded-lg bg-slate-50 px-3 py-2">
          <div className="col-span-2">
            <p className="text-xs font-semibold text-slate-800">{name}</p>
            <p className="text-xs text-slate-400">{sku} · {price}</p>
          </div>
          <span className="text-center text-sm font-bold text-slate-700">{stock}</span>
          <span className="text-right">
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge[status]}`}>{status}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function ReportsMockup() {
  const bars = [48, 65, 52, 80, 61, 95, 78];
  const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  return (
    <div className="p-5 space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Revenue", value: "₹4.2L", color: "text-blue-600" },
          { label: "Gross Profit", value: "₹1.1L", color: "text-emerald-600" },
          { label: "GST Collected", value: "₹42,800", color: "text-violet-600" },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-xl bg-slate-50 p-3 text-center">
            <p className="text-xs text-slate-400">{label}</p>
            <p className={`text-base font-bold mt-0.5 ${color}`}>{value}</p>
          </div>
        ))}
      </div>
      <div>
        <p className="text-xs text-slate-500 mb-2 font-medium">Weekly Sales (₹)</p>
        <div className="flex items-end gap-1.5 h-24">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-gradient-to-t from-blue-600 to-blue-400"
                style={{ height: `${h}%` }}
              />
              <span className="text-xs text-slate-400">{days[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-slate-100 p-3">
        <p className="text-xs font-semibold text-slate-600 mb-2">GST Summary (GSTR-1)</p>
        <div className="grid grid-cols-3 gap-1 text-xs">
          {[
            ["5% slab","₹82,400","₹4,120"],
            ["12% slab","₹1,24,000","₹14,880"],
            ["18% slab","₹36,000","₹6,480"],
          ].map(([slab, taxable, gst]) => (
            <div key={slab} className="rounded-lg bg-slate-50 px-2 py-1.5">
              <p className="font-medium text-slate-700">{slab}</p>
              <p className="text-slate-500">Tax: {gst}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UdhaarMockup() {
  const rows = [
    { name: "Ramesh Gupta",   amount: "₹8,400", due: "3 days", overdue: true  },
    { name: "Sunita Verma",   amount: "₹2,200", due: "12 days",overdue: false },
    { name: "Amit Textiles",  amount: "₹15,600",due: "Overdue",overdue: true  },
    { name: "Priya Fabrics",  amount: "₹4,750", due: "8 days", overdue: false },
  ];
  return (
    <div className="p-4 space-y-2">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-slate-700">Udhaar Ledger</span>
        <span className="text-sm font-bold text-red-600">₹30,950 due</span>
      </div>
      {rows.map(({ name, amount, due, overdue }) => (
        <div key={name} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${overdue ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"}`}>
              {name[0]}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800">{name}</p>
              <p className={`text-xs ${overdue ? "text-red-500 font-medium" : "text-slate-400"}`}>{due}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900">{amount}</span>
            <button className="rounded-md bg-emerald-600 px-2 py-0.5 text-xs text-white font-medium hover:bg-emerald-700">Settle</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function FeaturePreview() {
  const [active, setActive] = useState(0);
  const current = PREVIEWS[active];

  return (
    <section id="preview" className="py-24 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block rounded-full bg-indigo-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-4">
            Live Preview
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            See it in action
          </h2>
          <p className="mt-4 text-lg text-slate-500 max-w-xl mx-auto">
            Explore the key modules — each designed for speed and clarity on the shop floor.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Tab buttons */}
          <div className="flex lg:flex-col gap-2 lg:w-56 shrink-0 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
            {PREVIEWS.map(({ id, label, icon: Icon }, i) => (
              <button
                key={id}
                onClick={() => setActive(i)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-left whitespace-nowrap transition-all ${
                  active === i
                    ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
                {active === i && <ChevronRight className="ml-auto h-3.5 w-3.5" />}
              </button>
            ))}
          </div>

          {/* Preview card */}
          <div className="flex-1 rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
            {/* Fake browser bar */}
            <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
              <span className="h-3 w-3 rounded-full bg-red-400" />
              <span className="h-3 w-3 rounded-full bg-amber-400" />
              <span className="h-3 w-3 rounded-full bg-emerald-400" />
              <div className="ml-4 flex-1 rounded-md bg-white border border-slate-200 px-3 py-1 text-xs text-slate-400 font-mono">
                shopOS / {current.label.toLowerCase()}
              </div>
            </div>

            <div className="lg:grid lg:grid-cols-2 gap-0 min-h-72">
              {/* Description */}
              <div className="p-6 lg:border-r border-slate-100 flex flex-col justify-center">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mb-4">
                  <current.icon className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{current.headline}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{current.sub}</p>
                <Link
                  to="/register"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Try it now <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {/* Mockup */}
              <div className="bg-slate-50 border-t lg:border-t-0 border-slate-100">
                {current.mockup}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Security ────────────────────────────────────────────────────────── */
const SECURITY = [
  {
    icon: Lock,
    title: "JWT Authentication",
    desc: "Every request is verified with a signed JWT token. Tokens expire in 8 hours and rotate on each login session.",
  },
  {
    icon: Shield,
    title: "Role-based Access Control",
    desc: "Three built-in roles — Admin, Manager, Cashier — with route-level guards on every API endpoint using FastAPI dependencies.",
  },
  {
    icon: Layers,
    title: "bcrypt Password Hashing",
    desc: "Staff PINs are hashed with bcrypt before storage. Plain-text credentials never touch your database.",
  },
  {
    icon: FileText,
    title: "Full Audit Trail",
    desc: "Every stock adjustment is recorded with the actor, timestamp, and reason code. Nothing is silently modified.",
  },
  {
    icon: TrendingUp,
    title: "Shift-based Sessions",
    desc: "All billing activity is tied to an open shift session. Auto-close at midnight prevents ghost transactions.",
  },
  {
    icon: Globe,
    title: "GST Compliance",
    desc: "CGST/SGST for intra-state, IGST for inter-state. HSN codes and tax slabs are validated at invoice time.",
  },
];

function Security() {
  return (
    <section id="security" className="py-24 bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block rounded-full bg-slate-700 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-4">
            Security & Compliance
          </span>
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Enterprise-grade security, <br className="hidden sm:block" />
            <span className="text-blue-400">right out of the box.</span>
          </h2>
          <p className="mt-4 text-lg text-slate-400 max-w-xl mx-auto">
            ShopOS is built on modern security standards so your sales data and customer records stay protected.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SECURITY.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-700 bg-slate-800/60 p-6 hover:border-blue-500/50 hover:bg-slate-700/60 transition-all"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 mb-4">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Pricing ─────────────────────────────────────────────────────────── */
const PLANS = [
  {
    name: "Starter",
    price: "Free",
    sub: "Forever free",
    desc: "Perfect for a single-outlet shop just getting started.",
    cta: "Get started free",
    highlighted: false,
    features: [
      "1 shop outlet",
      "Up to 500 inventory items",
      "GST billing & PDF invoices",
      "Basic sales reports",
      "2 staff accounts",
      "Community support",
    ],
  },
  {
    name: "Professional",
    price: "₹999",
    sub: "per month",
    desc: "For growing shops that need full features and insights.",
    cta: "Start free trial",
    highlighted: true,
    badge: "Most Popular",
    features: [
      "3 shop outlets",
      "Unlimited inventory items",
      "GST + GSTR-1 reports",
      "Purchase orders & suppliers",
      "Udhaar & loyalty points",
      "Celery automated alerts",
      "10 staff accounts",
      "Email + WhatsApp reminders",
      "Priority support",
    ],
  },
  {
    name: "Enterprise",
    price: "Custom",
    sub: "tailored for you",
    desc: "Multi-branch chains with advanced analytics and integrations.",
    cta: "Contact sales",
    highlighted: false,
    features: [
      "Unlimited outlets",
      "Unlimited everything",
      "Custom reporting & P&L",
      "API access & webhooks",
      "White-label branding",
      "SSO / LDAP integration",
      "Dedicated account manager",
      "SLA-backed support",
    ],
  },
];

function Pricing() {
  return (
    <section id="pricing" className="py-24 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block rounded-full bg-blue-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-4">
            Pricing
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg text-slate-500 max-w-xl mx-auto">
            Start free. Upgrade when you grow. No hidden fees, no per-invoice charges.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3 lg:items-stretch">
          {PLANS.map(({ name, price, sub, desc, cta, highlighted, badge, features }) => (
            <div
              key={name}
              className={`relative flex flex-col rounded-2xl border p-8 transition-all ${
                highlighted
                  ? "border-blue-500 bg-gradient-to-b from-blue-600 to-indigo-700 shadow-2xl shadow-blue-200 scale-105"
                  : "border-slate-200 bg-white shadow-sm hover:shadow-md"
              }`}
            >
              {badge && (
                <span className="absolute -top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-900 shadow">
                  <Star className="h-3 w-3 fill-current" /> {badge}
                </span>
              )}

              <div className="mb-6">
                <h3 className={`text-lg font-bold mb-1 ${highlighted ? "text-white" : "text-slate-900"}`}>{name}</h3>
                <p className={`text-sm mb-4 ${highlighted ? "text-blue-200" : "text-slate-500"}`}>{desc}</p>
                <div className="flex items-end gap-1">
                  <span className={`text-4xl font-extrabold ${highlighted ? "text-white" : "text-slate-900"}`}>{price}</span>
                  <span className={`text-sm mb-1.5 ${highlighted ? "text-blue-200" : "text-slate-500"}`}>/{sub}</span>
                </div>
              </div>

              <ul className="space-y-3 mb-8 flex-1">
                {features.map(f => (
                  <li key={f} className="flex items-start gap-2.5">
                    <CheckCircle className={`h-4 w-4 mt-0.5 shrink-0 ${highlighted ? "text-blue-200" : "text-blue-500"}`} />
                    <span className={`text-sm ${highlighted ? "text-blue-100" : "text-slate-600"}`}>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                to="/register"
                className={`block w-full rounded-xl py-3 text-center text-sm font-semibold transition-all ${
                  highlighted
                    ? "bg-white text-blue-700 hover:bg-blue-50 shadow-md"
                    : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                }`}
              >
                {cta}
              </Link>
            </div>
          ))}
        </div>

        {/* Trust note */}
        <p className="mt-10 text-center text-sm text-slate-400">
          All plans include unlimited invoices during trial · No credit card required · Cancel any time
        </p>
      </div>
    </section>
  );
}

/* ─── CTA Banner ──────────────────────────────────────────────────────── */
function CTABanner() {
  return (
    <section className="py-20 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600">
      <div className="mx-auto max-w-4xl px-4 text-center">
        <IndianRupee className="mx-auto h-10 w-10 text-blue-200 mb-4" />
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
          Ready to modernise your shop?
        </h2>
        <p className="text-lg text-blue-100 mb-8 max-w-xl mx-auto">
          Join hundreds of Indian retailers who bill faster, track smarter, and grow with ShopOS.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-3.5 text-base font-bold text-blue-700 shadow-lg hover:bg-blue-50 transition-colors"
          >
            Create your free account <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/30 px-8 py-3.5 text-base font-semibold text-white hover:bg-white/10 transition-colors"
          >
            Sign in to your shop
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ──────────────────────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                <ShoppingBag className="h-4 w-4 text-white" />
              </div>
              <span className="text-white font-bold">ShopOS</span>
            </div>
            <p className="text-sm leading-relaxed">
              Full-stack shop management for Indian retail — garments, fabrics & accessories.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">Product</h4>
            <ul className="space-y-2 text-sm">
              {["Features","Pricing","Security","API Docs"].map(l => (
                <li key={l}><button className="hover:text-white transition-colors">{l}</button></li>
              ))}
            </ul>
          </div>

          {/* Stack */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">Tech Stack</h4>
            <ul className="space-y-2 text-sm">
              {["FastAPI + SQLAlchemy","React 18 + Vite","Tailwind CSS","Celery + Redis","PostgreSQL 16"].map(l => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">Account</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/register" className="hover:text-white transition-colors">Create account</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Sign in</Link></li>
              <li><a href="/api/docs" className="hover:text-white transition-colors">Swagger UI</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span>© 2025 ShopOS. Built with FastAPI & React.</span>
          <div className="flex items-center gap-1 text-slate-500">
            <Shield className="h-3 w-3" />
            <span>JWT secured · GST compliant · bcrypt hashed</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <FeaturePreview />
        <Security />
        <Pricing />
        <CTABanner />
      </main>
      <Footer />
    </div>
  );
}
