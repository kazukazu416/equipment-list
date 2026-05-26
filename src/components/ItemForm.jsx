import { useState, useEffect, useRef, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CATEGORIES, db } from '../db'

function useSupplierPresets() {
  const presets = useLiveQuery(() => db.supplierPresets.orderBy('name').toArray(), [])
  return presets ?? []
}

const EMPTY = { category: 'b01', name: '', quantity: 1, unitPrice: 0, supplier: '', memo: '' }

// マスター機材 → 候補リスト（マスター優先、なければ過去の機材名から補完）
function useEquipmentSuggestions() {
  const masterItems = useLiveQuery(() => db.masterItems.orderBy('name').toArray(), [])
  const pastItems = useLiveQuery(() => db.equipmentItems.toArray(), [])

  return useMemo(() => {
    const map = new Map()

    // 過去の機材名を先に積む（低優先）
    if (pastItems) {
      for (const item of pastItems) {
        if (!item.name) continue
        const existing = map.get(item.name)
        if (!existing || (item.id ?? 0) > (existing.id ?? 0)) {
          map.set(item.name, {
            name: item.name,
            category: item.category,
            unitPrice: item.unitPrice ?? 0,
            supplier: item.supplier ?? '',
            fromMaster: false,
          })
        }
      }
    }

    // マスター登録済みで上書き（高優先）
    if (masterItems) {
      for (const m of masterItems) {
        if (!m.name) continue
        map.set(m.name, {
          name: m.name,
          category: m.category,
          unitPrice: m.defaultUnitPrice ?? 0,
          supplier: m.defaultSupplier ?? '',
          fromMaster: true,
        })
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      // マスター登録済みを先に表示
      if (a.fromMaster !== b.fromMaster) return a.fromMaster ? -1 : 1
      return a.name.localeCompare(b.name, 'ja')
    })
  }, [masterItems, pastItems])
}

export default function ItemForm({ item, onSave, onCancel }) {
  const [form, setForm] = useState(EMPTY)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const nameInputRef = useRef(null)
  const suggestionsRef = useRef(null)
  const allSuggestions = useEquipmentSuggestions()
  const supplierPresets = useSupplierPresets()

  useEffect(() => {
    if (item) {
      setForm({
        category: item.category ?? 'b01',
        name: item.name ?? '',
        quantity: item.quantity ?? 1,
        unitPrice: item.unitPrice ?? 0,
        supplier: item.supplier ?? '',
        memo: item.memo ?? '',
      })
    } else {
      setForm(EMPTY)
    }
  }, [item])

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  // 入力値でフィルタリングした候補
  const suggestions = useMemo(() => {
    const q = form.name.trim().toLowerCase()
    if (!q) return []
    return allSuggestions
      .filter(s => s.name.toLowerCase().includes(q))
      .slice(0, 10)
  }, [form.name, allSuggestions])

  const selectSuggestion = (s) => {
    setForm(f => ({
      ...f,
      name: s.name,
      category: s.category ?? f.category,
      unitPrice: s.unitPrice ?? f.unitPrice,
      supplier: s.supplier !== '' ? s.supplier : f.supplier,
    }))
    setShowSuggestions(false)
    setHighlightIdx(-1)
  }

  const handleNameKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIdx(i => Math.min(i + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && highlightIdx >= 0) {
      e.preventDefault()
      selectSuggestion(suggestions[highlightIdx])
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const quantity = Number(form.quantity) || 0
    const unitPrice = Number(form.unitPrice) || 0
    onSave({ ...form, quantity, unitPrice, totalPrice: quantity * unitPrice })
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-end z-50" onClick={onCancel}>
      <div
        className="h-full w-full max-w-md bg-white dark:bg-[#252525] border-l border-gray-200 dark:border-[#333] shadow-xl p-6 overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {item?.id ? '機材を編集' : '機材を追加'}
          </h2>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">カテゴリ <span className="text-red-500">*</span></label>
            <select
              value={form.category}
              onChange={e => set('category', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {CATEGORIES.map(c => (
                <option key={c.code} value={c.code}>{c.code} - {c.label}</option>
              ))}
            </select>
          </div>

          {/* 機材名 + オートコンプリート */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">機材名 <span className="text-red-500">*</span></label>
            <input
              ref={nameInputRef}
              autoFocus
              type="text"
              value={form.name}
              onChange={e => { set('name', e.target.value); setShowSuggestions(true); setHighlightIdx(-1) }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onKeyDown={handleNameKeyDown}
              required
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="例: ARRI ALEXA 35"
              autoComplete="off"
            />

            {showSuggestions && suggestions.length > 0 && (
              <div
                ref={suggestionsRef}
                className="absolute z-10 left-0 right-0 top-full mt-1 bg-white dark:bg-[#2a2a2a] border border-gray-200 dark:border-[#444] rounded-md shadow-lg overflow-hidden"
              >
                {suggestions.map((s, idx) => (
                  <button
                    key={s.name}
                    type="button"
                    onMouseDown={() => selectSuggestion(s)}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 hover:bg-gray-50 dark:hover:bg-[#333] transition-colors ${
                      idx === highlightIdx ? 'bg-blue-50 dark:bg-blue-900/30' : ''
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-sm text-gray-900 dark:text-gray-100 truncate">{s.name}</span>
                      {s.fromMaster && (
                        <span className="flex-shrink-0 text-[10px] px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded font-medium">マスター</span>
                      )}
                    </div>
                    <div className="flex-shrink-0 flex items-center gap-3">
                      {s.supplier && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">{s.supplier}</span>
                      )}
                      {s.unitPrice > 0 && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">¥{s.unitPrice.toLocaleString()}</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">数量 <span className="text-red-500">*</span></label>
              <input
                type="number"
                min="0"
                data-field="quantity"
                value={form.quantity}
                onChange={e => set('quantity', e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">単価（円）</label>
              <input
                type="number"
                min="0"
                data-field="unitPrice"
                value={form.unitPrice}
                onChange={e => set('unitPrice', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="p-3 bg-gray-50 dark:bg-[#1A1A1A] rounded-md border border-gray-200 dark:border-[#333]">
            <span className="text-sm text-gray-500 dark:text-gray-400">金額: </span>
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              ¥{((Number(form.quantity) || 0) * (Number(form.unitPrice) || 0)).toLocaleString()}
            </span>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">発注先</label>
            <input
              type="text"
              value={form.supplier}
              onChange={e => set('supplier', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="例: togo, ビデサー"
            />
            {supplierPresets.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {supplierPresets.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => set('supplier', p.name)}
                    className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                      form.supplier === p.name
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-gray-300 dark:border-[#444] text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">メモ</label>
            <textarea
              value={form.memo}
              onChange={e => set('memo', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="備考・注意事項"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
            >
              {item?.id ? '保存' : '追加'}
            </button>
            <button type="button" onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100">
              キャンセル
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
