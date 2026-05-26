import { calcSupplierSummary, calcTax } from '../utils/export'

export default function SupplierSummary({ items }) {
  const summary = calcSupplierSummary(items)
  const subtotal = summary.reduce((s, [, v]) => s + v, 0)
  const tax = calcTax(subtotal)
  const totalWithTax = subtotal + tax

  if (summary.length === 0) return null

  return (
    <div className="bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#2a2a2a] rounded-xl p-4">
      <h3 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">発注先サマリー</h3>
      <div className="space-y-2 mb-3">
        {summary.map(([supplier, amount]) => (
          <div key={supplier} className="flex justify-between items-baseline gap-2">
            <span className="text-xs text-gray-600 dark:text-gray-400 truncate">{supplier}</span>
            <span className="text-xs font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap tabular-nums">¥{amount.toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-100 dark:border-[#2a2a2a] pt-2.5 space-y-1.5">
        <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500">
          <span>小計</span>
          <span className="tabular-nums">¥{subtotal.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500">
          <span>消費税（10%）</span>
          <span className="tabular-nums">¥{tax.toLocaleString()}</span>
        </div>
        <div className="flex justify-between items-baseline pt-2 border-t border-gray-100 dark:border-[#2a2a2a]">
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">合計（税込）</span>
          <span className="text-sm font-bold text-gray-900 dark:text-gray-100 tabular-nums">¥{totalWithTax.toLocaleString()}</span>
        </div>
      </div>
    </div>
  )
}
