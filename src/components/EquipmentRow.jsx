import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { updateEquipmentItem, deleteEquipmentItem } from '../db'

// テーブルセルのインライン編集コンポーネント
function InlineCell({ value, display, type = 'text', onSave, className = '', align = 'left', suggestions = [] }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [showSuggest, setShowSuggest] = useState(false)

  const open = () => { setDraft(String(value ?? '')); setEditing(true); setShowSuggest(suggestions.length > 0) }

  const commit = (val) => {
    const v = val !== undefined ? val : draft
    const saved = type === 'number' ? (Number(v) || 0) : String(v).trim()
    onSave(saved)
    setEditing(false)
    setShowSuggest(false)
  }

  const filtered = suggestions.filter(s =>
    !draft || s.toLowerCase().includes(draft.toLowerCase())
  )

  if (editing) {
    return (
      <div className="relative">
        <input
          autoFocus
          type={type}
          min={type === 'number' ? 0 : undefined}
          value={draft}
          onChange={e => { setDraft(e.target.value); setShowSuggest(suggestions.length > 0) }}
          onBlur={() => setTimeout(() => { commit(); setShowSuggest(false) }, 120)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); commit() }
            if (e.key === 'Escape') { setEditing(false); setShowSuggest(false) }
            if (e.key === 'Tab') { commit() }
          }}
          className={`w-full px-1.5 py-0 h-8 text-sm border border-blue-400 rounded bg-white dark:bg-[#252525] text-gray-900 dark:text-gray-100 focus:outline-none ${type === 'number' ? 'text-right' : ''}`}
        />
        {showSuggest && filtered.length > 0 && (
          <div className="absolute z-20 top-full left-0 right-0 bg-white dark:bg-[#2a2a2a] border border-gray-200 dark:border-[#444] rounded shadow-lg mt-0.5 max-h-40 overflow-y-auto">
            {filtered.map(s => (
              <button
                key={s}
                type="button"
                onMouseDown={() => commit(s)}
                className="w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 dark:hover:bg-[#333] text-gray-900 dark:text-gray-100"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      onClick={open}
      title="クリックして編集"
      className={`cursor-pointer rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 px-1 -mx-1 h-full flex items-center ${align === 'right' ? 'justify-end' : ''} ${className}`}
    >
      {display ?? (value || <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>)}
    </div>
  )
}

export default function EquipmentRow({ item, onEdit, catColor, supplierPresets = [] }) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  const save = (field, value) => {
    const patch = { [field]: value }
    if (field === 'quantity' || field === 'unitPrice') {
      const q = field === 'quantity' ? value : (item.quantity ?? 0)
      const u = field === 'unitPrice' ? value : (item.unitPrice ?? 0)
      patch.totalPrice = q * u
    }
    updateEquipmentItem(item.id, patch)
  }

  const toggleCheck = (e) => {
    e.stopPropagation()
    updateEquipmentItem(item.id, { isChecked: !item.isChecked })
  }

  const handleDelete = (e) => {
    e.stopPropagation()
    if (window.confirm(`「${item.name}」を削除しますか？`)) deleteEquipmentItem(item.id)
  }

  const checked = item.isChecked

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`group border-b border-gray-50 dark:border-[#222] hover:bg-blue-50/30 dark:hover:bg-[#232323] transition-colors ${checked ? 'opacity-35' : ''}`}
    >
      {/* ドラッグハンドル */}
      <td className="w-8 px-1" style={{ height: '40px' }}>
        <span
          {...attributes} {...listeners}
          className="cursor-grab active:cursor-grabbing text-gray-300 dark:text-gray-600 hover:text-gray-500 select-none text-lg leading-none block text-center"
        >⠿</span>
      </td>

      {/* カテゴリバー */}
      <td className="w-2 p-0">
        <div className="w-1.5 h-10 rounded-sm" style={{ backgroundColor: catColor }} />
      </td>

      {/* チェック */}
      <td className="w-8 px-2 text-center" style={{ height: '40px' }}>
        <input type="checkbox" checked={checked} onChange={toggleCheck}
          className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 cursor-pointer" />
      </td>

      {/* 機材名 */}
      <td className={`px-2 text-sm text-gray-900 dark:text-gray-100 ${checked ? 'line-through' : ''}`} style={{ height: '40px' }}>
        <InlineCell
          value={item.name}
          display={item.name || <span className="text-gray-300 dark:text-gray-600 italic text-xs">（未入力）</span>}
          onSave={v => save('name', v)}
        />
      </td>

      {/* 数量 */}
      <td className="px-2 text-sm text-gray-700 dark:text-gray-300" style={{ height: '40px', width: '60px' }}>
        <InlineCell value={item.quantity} type="number" align="right" onSave={v => save('quantity', v)} />
      </td>

      {/* 単価 */}
      <td className="px-2 text-sm text-gray-700 dark:text-gray-300" style={{ height: '40px', width: '90px' }}>
        <InlineCell
          value={item.unitPrice}
          display={item.unitPrice ? `¥${item.unitPrice.toLocaleString()}` : '—'}
          type="number"
          align="right"
          onSave={v => save('unitPrice', v)}
        />
      </td>

      {/* 金額 */}
      <td className="px-3 text-sm text-right font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap" style={{ height: '40px', width: '90px' }}>
        {item.totalPrice ? `¥${item.totalPrice.toLocaleString()}` : '—'}
      </td>

      {/* 発注先 */}
      <td className="px-2 text-sm text-gray-600 dark:text-gray-400" style={{ height: '40px', width: '120px' }}>
        <InlineCell
          value={item.supplier}
          onSave={v => save('supplier', v)}
          suggestions={supplierPresets}
        />
      </td>

      {/* メモ */}
      <td className="px-2 text-sm text-gray-500 dark:text-gray-500 max-w-[140px] truncate" style={{ height: '40px' }}>
        <InlineCell value={item.memo} onSave={v => save('memo', v)} />
      </td>

      {/* 編集・削除 */}
      <td className="w-16 px-1 text-center" style={{ height: '40px' }}>
        <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(item)} className="text-gray-400 hover:text-blue-500 text-xs px-1" title="フォームで編集">…</button>
          <button onClick={handleDelete} className="text-red-400 hover:text-red-600 text-xs px-1" title="削除">✕</button>
        </div>
      </td>
    </tr>
  )
}
