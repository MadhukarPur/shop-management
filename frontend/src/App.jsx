import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import ToastContainer from "./components/ui/Toast";

// Pages
import LandingPage from "./pages/LandingPage";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Dashboard from "./pages/Dashboard";
import StaffList from "./pages/staff/StaffList";
import ItemList from "./pages/inventory/ItemList";
import ItemForm from "./pages/inventory/ItemForm";
import ItemDetail from "./pages/inventory/ItemDetail";
import CustomerList from "./pages/customers/CustomerList";
import CustomerDetail from "./pages/customers/CustomerDetail";
import NewInvoice from "./pages/billing/NewInvoice";
import InvoiceList from "./pages/billing/InvoiceList";
import InvoiceDetail from "./pages/billing/InvoiceDetail";
import UdhaarList from "./pages/udhaar/UdhaarList";
import POList from "./pages/procurement/POList";
import POForm from "./pages/procurement/POForm";
import PODetail from "./pages/procurement/PODetail";
import SupplierList from "./pages/procurement/SupplierList";
import SalesReport from "./pages/reports/SalesReport";
import GSTReport from "./pages/reports/GSTReport";
import ProfitLoss from "./pages/reports/ProfitLoss";
import StockReport from "./pages/reports/StockReport";
import Settings from "./pages/settings/Settings";

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />

          {/* Staff */}
          <Route path="staff" element={<StaffList />} />

          {/* Inventory */}
          <Route path="inventory" element={<ItemList />} />
          <Route path="inventory/new" element={<ItemForm />} />
          <Route path="inventory/:id" element={<ItemDetail />} />
          <Route path="inventory/:id/edit" element={<ItemForm />} />

          {/* Customers */}
          <Route path="customers" element={<CustomerList />} />
          <Route path="customers/:id" element={<CustomerDetail />} />

          {/* Billing */}
          <Route path="billing/new" element={<NewInvoice />} />
          <Route path="billing" element={<InvoiceList />} />
          <Route path="billing/:id" element={<InvoiceDetail />} />

          {/* Udhaar */}
          <Route path="udhaar" element={<UdhaarList />} />

          {/* Procurement */}
          <Route path="procurement" element={<POList />} />
          <Route path="procurement/new" element={<POForm />} />
          <Route path="procurement/suppliers" element={<SupplierList />} />
          <Route path="procurement/:id" element={<PODetail />} />

          {/* Reports */}
          <Route path="reports/sales" element={<SalesReport />} />
          <Route path="reports/gst" element={<GSTReport />} />
          <Route path="reports/profit-loss" element={<ProfitLoss />} />
          <Route path="reports/stock" element={<StockReport />} />

          {/* Settings */}
          <Route path="settings" element={<Settings />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <ToastContainer />
    </>
  );
}
