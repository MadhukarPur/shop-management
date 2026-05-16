import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateItem, useUpdateItem, useItem } from "../../api/hooks";
import { useToastStore } from "../../store/toastStore";
import { PageSpinner } from "../../components/ui/Spinner";

const schema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  name_local: z.string().optional(),
  barcode: z.string().optional(),
  category: z.enum(["GARMENT", "FABRIC", "ACCESSORY"]),
  brand: z.string().optional(),
  hsn_code: z.string().optional(),
  unit: z.enum(["PIECE", "METRE", "SET", "KG", "ROLL"]),
  cost_price: z.coerce.number().min(0),
  selling_price: z.coerce.number().min(0),
  mrp: z.coerce.number().optional(),
  tax_slab: z.coerce.number().refine((v) => [0, 5, 12, 18, 28].includes(v)),
  reorder_level: z.coerce.number().int().min(0),
  has_variants: z.boolean().default(false),
});

export default function ItemForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToastStore();
  const isEdit = !!id;

  const { data: item, isLoading } = useItem(id);
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    values: item ? {
      ...item,
      cost_price: parseFloat(item.cost_price),
      selling_price: parseFloat(item.selling_price),
      mrp: item.mrp ? parseFloat(item.mrp) : undefined,
    } : { category: "GARMENT", unit: "PIECE", tax_slab: 5, reorder_level: 10, has_variants: false },
  });

  if (isLoading) return <PageSpinner />;

  const onSubmit = async (data) => {
    try {
      if (isEdit) {
        await updateItem.mutateAsync({ id: parseInt(id), ...data });
        showToast("Item updated", "success");
      } else {
        const created = await createItem.mutateAsync(data);
        showToast("Item created", "success");
        navigate(`/inventory/${created.id}`);
        return;
      }
      navigate(`/inventory/${id}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save item", "error");
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? "Edit Item" : "Add New Item"}</h1>
          <p className="page-subtitle">Fill in the item details below</p>
        </div>
        <button className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left panel */}
          <div className="card p-6 space-y-4">
            <h3 className="font-semibold text-slate-800 border-b border-slate-100 pb-3">Basic Information</h3>
            <div>
              <label className="label">Item Name *</label>
              <input className="input" {...register("name")} />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">Local Name</label>
              <input className="input" {...register("name_local")} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">SKU *</label>
                <input className="input font-mono" {...register("sku")} />
                {errors.sku && <p className="text-xs text-red-500 mt-1">{errors.sku.message}</p>}
              </div>
              <div>
                <label className="label">Barcode</label>
                <input className="input font-mono" {...register("barcode")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Category *</label>
                <select className="input" {...register("category")}>
                  <option value="GARMENT">Garment</option>
                  <option value="FABRIC">Fabric</option>
                  <option value="ACCESSORY">Accessory</option>
                </select>
              </div>
              <div>
                <label className="label">Unit *</label>
                <select className="input" {...register("unit")}>
                  <option value="PIECE">Piece</option>
                  <option value="METRE">Metre</option>
                  <option value="SET">Set</option>
                  <option value="KG">KG</option>
                  <option value="ROLL">Roll</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Brand</label>
                <input className="input" {...register("brand")} />
              </div>
              <div>
                <label className="label">HSN Code</label>
                <input className="input font-mono" {...register("hsn_code")} />
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <input type="checkbox" id="has_variants" className="rounded" {...register("has_variants")} />
              <label htmlFor="has_variants" className="text-sm text-slate-700">Has Size/Color Variants</label>
            </div>
          </div>

          {/* Right panel */}
          <div className="card p-6 space-y-4">
            <h3 className="font-semibold text-slate-800 border-b border-slate-100 pb-3">Pricing & Stock</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Cost Price (₹) *</label>
                <input className="input" type="number" step="0.01" {...register("cost_price")} />
                {errors.cost_price && <p className="text-xs text-red-500 mt-1">{errors.cost_price.message}</p>}
              </div>
              <div>
                <label className="label">Selling Price (₹) *</label>
                <input className="input" type="number" step="0.01" {...register("selling_price")} />
                {errors.selling_price && <p className="text-xs text-red-500 mt-1">{errors.selling_price.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">MRP (₹)</label>
                <input className="input" type="number" step="0.01" {...register("mrp")} />
              </div>
              <div>
                <label className="label">GST Slab *</label>
                <select className="input" {...register("tax_slab")}>
                  {[0, 5, 12, 18, 28].map(t => <option key={t} value={t}>{t}%</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Reorder Level</label>
              <input className="input" type="number" {...register("reorder_level")} />
              <p className="text-xs text-slate-400 mt-1">Alert when stock falls at or below this quantity</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={createItem.isPending || updateItem.isPending}>
            {createItem.isPending || updateItem.isPending ? "Saving…" : isEdit ? "Update Item" : "Create Item"}
          </button>
        </div>
      </form>
    </div>
  );
}
