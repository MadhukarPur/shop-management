import { useState } from "react";
import { Plus, Search, Package, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useItems } from "../../api/hooks";
import { formatCurrency, formatQty, statusBadge } from "../../utils/format";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";

const CATEGORIES = ["", "GARMENT", "FABRIC", "ACCESSORY"];

export default function ItemList() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const navigate = useNavigate();

  const { data: items = [], isLoading } = useItems({
    search: search || undefined,
    category: category || undefined,
    is_active: true,
  });

  if (isLoading) return <PageSpinner />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">{items.length} items</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => navigate("/inventory/adjust")}>
            Stock Adjustment
          </button>
          <button className="btn-primary" onClick={() => navigate("/inventory/new")}>
            <Plus className="h-4 w-4" /> Add Item
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search name or SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${category === c ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            >
              {c || "All"}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No items found"
          description="Add your first inventory item"
          action={<button className="btn-primary" onClick={() => navigate("/inventory/new")}><Plus className="h-4 w-4" /> Add Item</button>}
        />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Item</th>
                <th className="th">SKU</th>
                <th className="th">Category</th>
                <th className="th">Unit</th>
                <th className="th">Selling Price</th>
                <th className="th">Cost Price</th>
                <th className="th">Stock</th>
                <th className="th">Tax</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const qty = parseFloat(item.stock?.qty_on_hand || 0);
                const isLow = qty <= item.reorder_level;
                return (
                  <tr key={item.id} className="tr-hover cursor-pointer" onClick={() => navigate(`/inventory/${item.id}`)}>
                    <td className="td">
                      <div className="flex items-center gap-3">
                        {item.image_url ? (
                          <img src={item.image_url} alt="" className="h-9 w-9 rounded-lg object-cover border border-slate-200" />
                        ) : (
                          <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center">
                            <Package className="h-5 w-5 text-slate-400" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-slate-900">{item.name}</p>
                          {item.brand && <p className="text-xs text-slate-400">{item.brand}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="td text-slate-500 font-mono text-xs">{item.sku}</td>
                    <td className="td"><span className="badge-gray">{item.category}</span></td>
                    <td className="td text-slate-500">{item.unit}</td>
                    <td className="td font-medium">{formatCurrency(item.selling_price)}</td>
                    <td className="td text-slate-500">{formatCurrency(item.cost_price)}</td>
                    <td className="td">
                      <div className="flex items-center gap-1.5">
                        {isLow && <AlertTriangle className="h-4 w-4 text-amber-500" />}
                        <span className={isLow ? "font-semibold text-amber-600" : "text-slate-700"}>
                          {formatQty(qty)} {item.unit}
                        </span>
                      </div>
                    </td>
                    <td className="td text-slate-500">{item.tax_slab}%</td>
                    <td className="td" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="text-xs text-primary-600 hover:underline"
                        onClick={() => navigate(`/inventory/${item.id}`)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
