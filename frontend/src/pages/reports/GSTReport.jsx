import { useState } from "react";
import { useGSTReport } from "../../api/hooks";
import { formatCurrency } from "../../utils/format";
import { PageSpinner } from "../../components/ui/Spinner";

export default function GSTReport() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const { data, isLoading } = useGSTReport(month);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">GST Report</h1>
      </div>

      <div className="card p-4 mb-6 flex gap-3">
        <div className="flex gap-2 items-center">
          <label className="label mb-0">Month:</label>
          <input className="input w-40" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>

      {isLoading ? <PageSpinner /> : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              ["Total CGST", formatCurrency(data?.totals?.cgst)],
              ["Total SGST", formatCurrency(data?.totals?.sgst)],
              ["Total IGST", formatCurrency(data?.totals?.igst)],
            ].map(([label, val]) => (
              <div key={label} className="stat-card">
                <p className="section-label">{label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{val}</p>
              </div>
            ))}
          </div>

          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">HSN Code</th><th className="th">Tax Slab</th>
                  <th className="th">Taxable Value</th><th className="th">CGST</th>
                  <th className="th">SGST</th><th className="th">IGST</th>
                  <th className="th">Total Tax</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data || []).map((row, i) => (
                  <tr key={i} className="tr-hover">
                    <td className="td font-mono">{row.hsn_code}</td>
                    <td className="td">{row.tax_slab}%</td>
                    <td className="td">{formatCurrency(row.taxable_value)}</td>
                    <td className="td">{formatCurrency(row.cgst)}</td>
                    <td className="td">{formatCurrency(row.sgst)}</td>
                    <td className="td">{formatCurrency(row.igst)}</td>
                    <td className="td font-semibold">{formatCurrency(row.total_tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
