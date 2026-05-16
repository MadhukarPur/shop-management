import { format, parseISO, isValid } from "date-fns";

export function formatQty(qty) {
  if (qty === null || qty === undefined) return "0";
  const n = parseFloat(qty);
  if (Number.isInteger(n)) return n.toString();
  return n.toString().replace(/\.?0+$/, "");
}

export function formatCurrency(amount, symbol = "₹") {
  if (amount === null || amount === undefined) return `${symbol}0.00`;
  return `${symbol}${parseFloat(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

export function formatDate(date, fmt = "dd/MM/yyyy") {
  if (!date) return "-";
  try {
    const d = typeof date === "string" ? parseISO(date) : date;
    return isValid(d) ? format(d, fmt) : "-";
  } catch {
    return "-";
  }
}

export function formatDateTime(date) {
  return formatDate(date, "dd/MM/yyyy HH:mm");
}

export function loyaltyTier(points) {
  if (points >= 5000) return { label: "Gold", color: "badge-amber" };
  if (points >= 1000) return { label: "Silver", color: "badge-gray" };
  return { label: "Bronze", color: "badge-amber" };
}

export function roleBadge(role) {
  const map = {
    ADMIN: "badge-violet",
    MANAGER: "badge-blue",
    CASHIER: "badge-green",
    STOREKEEPER: "badge-amber",
  };
  return map[role] || "badge-gray";
}

export function statusBadge(status) {
  const map = {
    PAID: "badge-green",
    PARTIAL: "badge-amber",
    CANCELLED: "badge-red",
    PENDING: "badge-amber",
    SETTLED: "badge-green",
    DRAFT: "badge-gray",
    SENT: "badge-blue",
    RECEIVED: "badge-green",
  };
  return map[status] || "badge-gray";
}
