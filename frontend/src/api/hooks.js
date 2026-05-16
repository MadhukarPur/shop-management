import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import client from "./client";

// ---- Auth ----
export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => client.get("/auth/me").then(r => r.data) });

// ---- Staff ----
export const useStaff = (params) => useQuery({ queryKey: ["staff", params], queryFn: () => client.get("/staff/", { params }).then(r => r.data) });
export const useCreateStaff = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.post("/staff/", d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["staff"]) }); };
export const useUpdateStaff = () => { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, ...d }) => client.put(`/staff/${id}`, d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["staff"]) }); };

// ---- Inventory ----
export const useItems = (params) => useQuery({ queryKey: ["items", params], queryFn: () => client.get("/inventory/items/", { params }).then(r => r.data) });
export const useItem = (id) => useQuery({ queryKey: ["item", id], queryFn: () => client.get(`/inventory/items/${id}`).then(r => r.data), enabled: !!id });
export const useItemSearch = (q) => useQuery({ queryKey: ["item-search", q], queryFn: () => client.get("/inventory/items/search", { params: { q } }).then(r => r.data), enabled: q?.length > 0 });
export const useCreateItem = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.post("/inventory/items/", d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["items"]) }); };
export const useUpdateItem = () => { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, ...d }) => client.put(`/inventory/items/${id}`, d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["items"]) }); };
export const useLowStock = () => useQuery({ queryKey: ["low-stock"], queryFn: () => client.get("/inventory/items/low-stock").then(r => r.data) });
export const useAdjustStock = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.post("/inventory/stock/adjust", d).then(r => r.data), onSuccess: () => { qc.invalidateQueries(["items"]); qc.invalidateQueries(["adjustments"]); } }); };
export const useAdjustments = (params) => useQuery({ queryKey: ["adjustments", params], queryFn: () => client.get("/inventory/stock/adjustments", { params }).then(r => r.data) });

// ---- Procurement ----
export const useSuppliers = (params) => useQuery({ queryKey: ["suppliers", params], queryFn: () => client.get("/procurement/suppliers/", { params }).then(r => r.data) });
export const useCreateSupplier = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.post("/procurement/suppliers/", d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["suppliers"]) }); };
export const usePOs = (params) => useQuery({ queryKey: ["pos", params], queryFn: () => client.get("/procurement/purchase-orders/", { params }).then(r => r.data) });
export const usePO = (id) => useQuery({ queryKey: ["po", id], queryFn: () => client.get(`/procurement/purchase-orders/${id}`).then(r => r.data), enabled: !!id });
export const useCreatePO = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.post("/procurement/purchase-orders/", d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["pos"]) }); };
export const useSendPO = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (id) => client.post(`/procurement/purchase-orders/${id}/send`).then(r => r.data), onSuccess: () => { qc.invalidateQueries(["pos"]); qc.invalidateQueries(["po"]); } }); };
export const useReceivePO = () => { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, ...d }) => client.post(`/procurement/purchase-orders/${id}/receive`, d).then(r => r.data), onSuccess: () => { qc.invalidateQueries(["pos"]); qc.invalidateQueries(["items"]); } }); };

// ---- Customers ----
export const useCustomers = (params) => useQuery({ queryKey: ["customers", params], queryFn: () => client.get("/customers/", { params }).then(r => r.data) });
export const useCustomer = (id) => useQuery({ queryKey: ["customer", id], queryFn: () => client.get(`/customers/${id}`).then(r => r.data), enabled: !!id });
export const useCustomerSearch = (q) => useQuery({ queryKey: ["customer-search", q], queryFn: () => client.get("/customers/search", { params: { q } }).then(r => r.data), enabled: q?.length > 1 });
export const useCreateCustomer = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.post("/customers/", d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["customers"]) }); };
export const useUpdateCustomer = () => { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, ...d }) => client.put(`/customers/${id}`, d).then(r => r.data), onSuccess: () => { qc.invalidateQueries(["customers"]); qc.invalidateQueries(["customer"]); } }); };
export const useCustomerUdhaars = (id) => useQuery({ queryKey: ["customer-udhaars", id], queryFn: () => client.get(`/customers/${id}/udhaars`).then(r => r.data), enabled: !!id });

// ---- Billing ----
export const useInvoices = (params) => useQuery({ queryKey: ["invoices", params], queryFn: () => client.get("/billing/invoices/", { params }).then(r => r.data) });
export const useInvoice = (id) => useQuery({ queryKey: ["invoice", id], queryFn: () => client.get(`/billing/invoices/${id}`).then(r => r.data), enabled: !!id });
export const useCreateInvoice = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.post("/billing/invoices/", d).then(r => r.data), onSuccess: () => { qc.invalidateQueries(["invoices"]); qc.invalidateQueries(["items"]); } }); };
export const useCancelInvoice = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (id) => client.post(`/billing/invoices/${id}/cancel`).then(r => r.data), onSuccess: () => qc.invalidateQueries(["invoices"]) }); };
export const useUdhaars = (params) => useQuery({ queryKey: ["udhaars", params], queryFn: () => client.get("/udhaar/", { params }).then(r => r.data) });
export const useSettleUdhaar = () => { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, ...d }) => client.post(`/udhaar/${id}/settle`, d).then(r => r.data), onSuccess: () => { qc.invalidateQueries(["udhaars"]); qc.invalidateQueries(["customers"]); } }); };

// ---- Reports ----
export const useDashboard = () => useQuery({ queryKey: ["dashboard"], queryFn: () => client.get("/reports/dashboard").then(r => r.data), refetchInterval: 60000 });
export const useSalesReport = (params) => useQuery({ queryKey: ["sales-report", params], queryFn: () => client.get("/reports/sales", { params }).then(r => r.data) });
export const useGSTReport = (month) => useQuery({ queryKey: ["gst-report", month], queryFn: () => client.get("/reports/gst", { params: { month } }).then(r => r.data), enabled: !!month });
export const useProfitLoss = (params) => useQuery({ queryKey: ["profit-loss", params], queryFn: () => client.get("/reports/profit-loss", { params }).then(r => r.data) });
export const useStockReport = (params) => useQuery({ queryKey: ["stock-report", params], queryFn: () => client.get("/reports/stock", { params }).then(r => r.data) });

// ---- Settings ----
export const useSettings = () => useQuery({ queryKey: ["settings"], queryFn: () => client.get("/settings/").then(r => r.data) });
export const usePublicSettings = () => useQuery({ queryKey: ["public-settings"], queryFn: () => client.get("/settings/public").then(r => r.data) });
export const useUpsertSetting = () => { const qc = useQueryClient(); return useMutation({ mutationFn: ({ key, value }) => client.put(`/settings/${key}`, { value }).then(r => r.data), onSuccess: () => qc.invalidateQueries(["settings"]) }); };
export const useBulkUpsertSettings = () => { const qc = useQueryClient(); return useMutation({ mutationFn: (d) => client.put("/settings/bulk", d).then(r => r.data), onSuccess: () => qc.invalidateQueries(["settings"]) }); };
