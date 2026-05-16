import { useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Package, Users, Receipt, ShoppingCart, TrendingUp,
  Settings, LogOut, ChevronLeft, ChevronRight, Store, FileText,
  AlertCircle, UserSquare2, CreditCard, BarChart3,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useSettings } from "../../api/hooks";

const PATH_LABELS = {
  "/": "Dashboard",
  "/inventory": "Inventory",
  "/inventory/new": "New Item",
  "/inventory/adjust": "Stock Adjustment",
  "/customers": "Customers",
  "/billing/new": "New Invoice",
  "/billing": "Invoices",
  "/udhaar": "Udhaar (Credit)",
  "/procurement": "Purchase Orders",
  "/procurement/suppliers": "Suppliers",
  "/reports/sales": "Sales Report",
  "/reports/gst": "GST Report",
  "/reports/profit-loss": "Profit & Loss",
  "/reports/stock": "Stock Report",
  "/staff": "Staff Management",
  "/settings": "Settings",
};

const NAV = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard", exact: true },
  { to: "/billing/new", icon: Receipt, label: "New Invoice" },
  { to: "/billing", icon: FileText, label: "Invoices" },
  { to: "/udhaar", icon: CreditCard, label: "Udhaar" },
  { to: "/customers", icon: Users, label: "Customers" },
  { to: "/inventory", icon: Package, label: "Inventory" },
  { to: "/procurement", icon: ShoppingCart, label: "Purchase Orders" },
  { label: "REPORTS", header: true },
  { to: "/reports/sales", icon: TrendingUp, label: "Sales" },
  { to: "/reports/gst", icon: BarChart3, label: "GST" },
  { to: "/reports/profit-loss", icon: BarChart3, label: "Profit & Loss" },
  { to: "/reports/stock", icon: AlertCircle, label: "Stock Report" },
  { label: "MANAGE", header: true },
  { to: "/staff", icon: UserSquare2, label: "Staff", roles: ["ADMIN"] },
  { to: "/settings", icon: Settings, label: "Settings", roles: ["ADMIN"] },
];

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const { staff, clearAuth } = useAuthStore();
  const { data: settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { clearAuth(); navigate("/login"); };

  const breadcrumb = PATH_LABELS[location.pathname] || location.pathname.split("/").filter(Boolean).join(" / ");
  const shopName = settings?.shop_name || "Shop Management";

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className={`flex flex-col bg-blue-900 text-blue-100 transition-all duration-200 ${collapsed ? "w-16" : "w-56"} flex-shrink-0`}>
        {/* Logo */}
        <div className={`flex items-center gap-2.5 px-3 py-4 border-b border-blue-700 ${collapsed ? "justify-center" : "justify-between"}`}>
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <Store className="h-6 w-6 text-blue-300 flex-shrink-0" />
              <span className="text-sm font-bold text-white truncate">{shopName}</span>
            </div>
          )}
          {collapsed && <Store className="h-6 w-6 text-blue-300" />}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-blue-300 hover:text-white p-1 rounded flex-shrink-0"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* User info */}
        {!collapsed && (
          <div className="px-3 py-2 border-b border-blue-700 text-center">
            <p className="text-sm text-white font-medium truncate">{staff?.first_name} {staff?.last_name}</p>
            <p className="text-xs text-blue-300">{staff?.role}</p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2 px-1.5 space-y-0.5">
          {NAV.map((item, idx) => {
            if (item.header) {
              return !collapsed ? (
                <p key={idx} className="text-xs font-semibold uppercase tracking-wider text-blue-400 mt-4 mb-1 px-2">{item.label}</p>
              ) : <div key={idx} className="my-1 border-t border-blue-700" />;
            }
            if (item.roles && !item.roles.includes(staff?.role)) return null;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? "bg-blue-700 text-white font-semibold"
                      : "hover:bg-blue-800 text-blue-200 hover:text-white"
                  } ${collapsed ? "justify-center" : ""}`
                }
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-2 border-t border-blue-700">
          <button
            onClick={handleLogout}
            className={`flex items-center gap-2 w-full rounded-lg px-3 py-2 text-sm bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors ${collapsed ? "justify-center" : ""}`}
          >
            <LogOut className="h-4 w-4 flex-shrink-0" />
            {!collapsed && "Logout"}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center gap-4 bg-white border-b border-gray-200 px-6 py-3 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <h1 className="font-bold text-blue-900">{shopName}</h1>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
              {breadcrumb}
            </span>
          </div>
          <div className="ml-auto flex items-center gap-3 text-sm text-gray-500">
            <span className="h-2 w-2 rounded-full bg-green-500 inline-block" title="Online" />
            Hi, {staff?.first_name}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
