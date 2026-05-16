import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Edit, ArrowLeft } from "lucide-react";
import { useItem, useAdjustments } from "../../api/hooks";
import { formatCurrency, formatQty, formatDateTime } from "../../utils/format";
import { PageSpinner } from "../../components/ui/Spinner";
import StockAdjustModal from "./StockAdjustModal";

const TABS = ["Overview", "Variants", "Adjustments"];

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState("Overview");
  const [showAdjust, setShowAdjust] = useState(false);

  const { data: item, isLoading } = useItem(id);
  const { data: adjustments = [] } = useAdjustments({ item_id: id });

  if (isLoading) return <PageSpinner />;
  if (!item) return <div className="text-center py-16 text-slate-400">Item not found</div>;

  const qty = parseFloat(item.stock?.qty_on_hand || 0);
  const isLow = qty <= item.reorder_level;

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn-icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="page-title">{item.name}</h1>
            <p className="page-subtitle font-mono text-xs">SKU: {item.sku}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => setShowAdjust(true)}>Adjust Stock</button>
          <button className="btn-primary" onClick={() => navigate(`/inventory/${id}/edit`)}>
            <Edit className="h-4 w-4" /> Edit
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t ? "border-primary-600 text-primary-700" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Stock card */}
          <div className="stat-card">
            <p className="section-label">Current Stock</p>
            <p className={`text-3xl font-bold mt-1 ${isLow ? "text-amber-600" : "text-slate-900"}`}>
              {formatQty(qty)}
            </p>
            <p className="text-sm text-slate-400 mt-1">{item.unit} • Reorder at {item.reorder_level}</p>
            {isLow && <p className="text-xs text-amber-600 font-medium mt-2">⚠ Low stock</p>}
          </div>
          {/* Pricing card */}
          <div className="stat-card">
            <p className="section-label">Pricing</p>
            <div className="space-y-2 mt-2">
              <div className="flex justify-between text-sm"><span className="text-slate-500">Cost:</span><span className="font-medium">{formatCurrency(item.cost_price)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Selling:</span><span className="font-medium text-primary-700">{formatCurrency(item.selling_price)}</span></div>
              {item.mrp && <div className="flex justify-between text-sm"><span className="text-slate-500">MRP:</span><span>{formatCurrency(item.mrp)}</span></div>}
            </div>
          </div>
          {/* Details */}
          <div className="stat-card">
            <p className="section-label">Details</p>
            <div className="space-y-2 mt-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Category:</span><span>{item.category}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Brand:</span><span>{item.brand || "-"}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">HSN:</span><span className="font-mono">{item.hsn_code || "-"}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">GST:</span><span>{item.tax_slab}%</span></div>
            </div>
          </div>
        </div>
      )}

      {tab === "Variants" && (
        <div className="card">
          {item.variants?.length === 0 ? (
            <div className="p-8 text-center text-slate-400">No variants. Enable variants on the item to add size/color options.</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Size</th><th className="th">Color</th>
                  <th className="th">Barcode</th><th className="th">Cost</th>
                  <th className="th">Selling</th><th className="th">Stock</th>
                </tr>
              </thead>
              <tbody>
                {item.variants?.map((v) => (
                  <tr key={v.id} className="tr-hover">
                    <td className="td">{v.size || "-"}</td>
                    <td className="td">{v.color || "-"}</td>
                    <td className="td font-mono text-xs">{v.barcode || "-"}</td>
                    <td className="td">{v.cost_price ? formatCurrency(v.cost_price) : "—"}</td>
                    <td className="td">{v.selling_price ? formatCurrency(v.selling_price) : "—"}</td>
                    <td className="td">{formatQty(v.stock?.qty_on_hand || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "Adjustments" && (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Date</th><th className="th">Before</th>
                <th className="th">Delta</th><th className="th">After</th>
                <th className="th">Reason</th><th className="th">Notes</th>
              </tr>
            </thead>
            <tbody>
              {adjustments.map((a) => (
                <tr key={a.id} className="tr-hover">
                  <td className="td text-xs text-slate-400">{formatDateTime(a.created_at)}</td>
                  <td className="td">{formatQty(a.qty_before)}</td>
                  <td className="td">
                    <span className={parseFloat(a.qty_delta) >= 0 ? "text-emerald-600" : "text-red-600"}>
                      {parseFloat(a.qty_delta) >= 0 ? "+" : ""}{formatQty(a.qty_delta)}
                    </span>
                  </td>
                  <td className="td font-medium">{formatQty(a.qty_after)}</td>
                  <td className="td"><span className="badge-gray">{a.reason}</span></td>
                  <td className="td text-slate-400 text-xs">{a.notes || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdjust && <StockAdjustModal item={item} onClose={() => setShowAdjust(false)} />}
    </div>
  );
}
