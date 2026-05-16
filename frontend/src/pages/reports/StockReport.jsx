import { useState } from "react";
import { useStockReport } from "../../api/hooks";
import { formatCurrency, formatQty } from "../../utils/format";
import { PageSpinner } from "../../components/ui/Spinner";
import EmptyState from "../../components/ui/EmptyState";

export default function StockReport() {
  const [statusFilter, setStatusFilter] = useState("");
  const { data: items = [], isLoading } = useStockReport({ status: statusFilter || undefined });

  const STATUS_BADGE = { OK: "badge-green", LOW: "badge-amber", OUT: "badge-red" };

  if (isLoading) return <PageSpinner />;

  const totalValue = items.reduce((a, i) => a + i.value, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Stock Report</h1>
          <p className="page-subtitle">Total stock value: {formatCurrency(totalValue)}</p>
        </div>
        <div className="flex gap-1">
          {["", "LOW", "OUT"].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${statusFilter === s ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {s || "All"}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No items match the filter" />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr><th className="th">Item</th><th className="th">SKU</th><th className="th">Unit</th><th className="th">On Hand</th><th className="th">Reorder At</th><th className="th">Status</th><th className="th text-right">Stock Value</th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className={`tr-hover ${item.status === "OUT" ? "bg-red-50" : item.status === "LOW" ? "bg-amber-50" : ""}`}>
                  <td className="td font-medium">{item.name}</td>
                  <td className="td font-mono text-xs text-slate-400">{item.sku}</td>
                  <td className="td text-slate-400">{item.unit}</td>
                  <td className="td font-medium">{formatQty(item.qty_on_hand)}</td>
                  <td className="td text-slate-400">{item.reorder_level}</td>
                  <td className="td"><span className={STATUS_BADGE[item.status] || "badge-gray"}>{item.status}</span></td>
                  <td className="td text-right font-medium">{formatCurrency(item.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
