import { useState, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, CATEGORIES, getCategoryColor, getCategoryLabel, createMasterItem, updateMasterItem, deleteMasterItem, createSupplierPreset, deleteSupplierPreset } from '../db'

const EMPTY_FORM = { category: 'b01', name: '', defaultUnitPrice: 0, defaultSupplier: '', memo: '' }

function MasterForm({ item, onSave, onCancel }) {
  const [form, setForm] = useState(item ?? EMPTY_FORM)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({ ...form, defaultUnitPrice: Number(form.defaultUnitPrice) || 0 })
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-end z-50" onClick={onCancel}>
      <div
        className="h-full w-full max-w-md bg-white dark:bg-[#252525] border-l border-gray-200 dark:border-[#333] shadow-xl p-6 overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {item?.id ? 'マスター機材を編集' : 'マスター機材を追加'}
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

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">機材名 <span className="text-red-500">*</span></label>
            <input
              autoFocus
              type="text"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              required
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="例: ARRI ALEXA 35"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">デフォルト単価（円）</label>
              <input
                type="number"
                min="0"
                value={form.defaultUnitPrice}
                onChange={e => set('defaultUnitPrice', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">デフォルト発注先</label>
              <input
                type="text"
                value={form.defaultSupplier}
                onChange={e => set('defaultSupplier', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="例: togo"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">メモ</label>
            <textarea
              value={form.memo}
              onChange={e => set('memo', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="備考"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors">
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

export default function MasterList({ onBack, dark, onToggleTheme }) {
  const masterItems = useLiveQuery(() => db.masterItems.orderBy('name').toArray(), [])
  const supplierPresets = useLiveQuery(() => db.supplierPresets.orderBy('name').toArray(), [])
  const [newPreset, setNewPreset] = useState('')
  const [editingItem, setEditingItem] = useState(null)
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const filtered = useMemo(() => {
    if (!masterItems) return []
    return masterItems.filter(item => {
      const matchCat = !filterCat || item.category === filterCat
      const matchSearch = !search || item.name.toLowerCase().includes(search.toLowerCase())
      return matchCat && matchSearch
    })
  }, [masterItems, search, filterCat])

  // カテゴリ別にグループ化
  const grouped = useMemo(() => {
    const map = {}
    for (const item of filtered) {
      if (!map[item.category]) map[item.category] = []
      map[item.category].push(item)
    }
    return CATEGORIES
      .filter(c => map[c.code])
      .map(c => ({ code: c.code, label: c.label, color: c.color, items: map[c.code] }))
  }, [filtered])

  const handleSave = async (formData) => {
    if (editingItem?.id) {
      await updateMasterItem(editingItem.id, formData)
    } else {
      await createMasterItem(formData)
    }
    setEditingItem(null)
  }

  const handleDelete = async (id) => {
    await deleteMasterItem(id)
    setDeleteConfirm(null)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#1A1A1A] flex flex-col">
      {/* ヘッダー */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#1E1E1E] border-b border-gray-200 dark:border-[#333] shadow-sm">
        <div className="flex items-center gap-3 px-4 h-14">
          <button
            onClick={onBack}
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 flex items-center gap-1"
          >
            ← 案件一覧
          </button>
          <div className="h-5 w-px bg-gray-300 dark:bg-[#444]" />
          <h1 className="text-base font-semibold text-gray-900 dark:text-gray-100">機材マスター</h1>
          <span className="text-xs text-gray-400 dark:text-gray-600">({masterItems?.length ?? 0}件)</span>
          <div className="flex-1" />
          <button
            onClick={() => setEditingItem({})}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
          >
            ＋ 機材を追加
          </button>
          <button
            onClick={onToggleTheme}
            className="w-8 h-8 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 rounded-md hover:bg-gray-100 dark:hover:bg-[#2a2a2a]"
          >
            {dark ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        {/* 検索・フィルター */}
        <div className="flex gap-3 mb-6">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="機材名で検索..."
            className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#252525] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filterCat}
            onChange={e => setFilterCat(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#252525] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">すべてのカテゴリ</option>
            {CATEGORIES.map(c => (
              <option key={c.code} value={c.code}>{c.code} - {c.label}</option>
            ))}
          </select>
        </div>

        {masterItems?.length === 0 && (
          <div className="text-center py-20 text-gray-400 dark:text-gray-600">
            <p className="text-lg">マスター機材がまだありません</p>
            <p className="text-sm mt-1">「＋ 機材を追加」から登録してください</p>
          </div>
        )}

        {grouped.map(({ code, label, color, items }) => (
          <div key={code} className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: color }} />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{code}</span>
              <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{label}</span>
              <span className="text-xs text-gray-400">({items.length})</span>
            </div>
            <div className="bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#333] rounded-lg overflow-hidden">
              <table className="w-full">
                <tbody>
                  {items.map((item, idx) => (
                    <tr
                      key={item.id}
                      className={`group flex items-center border-b border-gray-100 dark:border-[#2a2a2a] last:border-b-0 hover:bg-gray-50 dark:hover:bg-[#2a2a2a] cursor-pointer transition-colors ${idx % 2 === 1 ? 'bg-gray-50/50 dark:bg-[#252525]/50' : ''}`}
                      style={{ height: '40px' }}
                      onClick={() => setEditingItem(item)}
                    >
                      <td className="flex-1 px-4 text-sm text-gray-900 dark:text-gray-100 min-w-0 truncate">
                        {item.name}
                      </td>
                      <td className="px-4 text-sm text-right text-gray-500 dark:text-gray-400 whitespace-nowrap w-32">
                        {item.defaultUnitPrice > 0 ? `¥${item.defaultUnitPrice.toLocaleString()}` : '—'}
                      </td>
                      <td className="px-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap w-32">
                        {item.defaultSupplier || '—'}
                      </td>
                      <td className="px-3 w-12 text-center">
                        <button
                          onClick={e => { e.stopPropagation(); setDeleteConfirm(item.id) }}
                          className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 text-sm transition-opacity"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* 発注先プリセット管理 */}
      <div className="max-w-4xl w-full mx-auto px-4 pb-8">
        <div className="bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#333] rounded-lg p-4">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">発注先プリセット</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {(supplierPresets ?? []).map(p => (
              <div key={p.id} className="flex items-center gap-1 px-2.5 py-1 bg-gray-100 dark:bg-[#2a2a2a] rounded-full text-sm text-gray-700 dark:text-gray-300">
                <span>{p.name}</span>
                <button
                  onClick={() => deleteSupplierPreset(p.id)}
                  className="text-gray-400 hover:text-red-500 text-xs leading-none ml-0.5"
                  title="削除"
                >
                  ×
                </button>
              </div>
            ))}
            {(supplierPresets ?? []).length === 0 && (
              <span className="text-sm text-gray-400 dark:text-gray-600">まだプリセットがありません</span>
            )}
          </div>
          <form
            onSubmit={async e => {
              e.preventDefault()
              if (!newPreset.trim()) return
              await createSupplierPreset(newPreset.trim())
              setNewPreset('')
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newPreset}
              onChange={e => setNewPreset(e.target.value)}
              placeholder="発注先名を入力..."
              className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button type="submit" className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors">
              追加
            </button>
          </form>
        </div>
      </div>

      {editingItem !== null && (
        <MasterForm
          item={editingItem?.id ? editingItem : null}
          onSave={handleSave}
          onCancel={() => setEditingItem(null)}
        />
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-[#252525] border border-gray-200 dark:border-[#333] rounded-lg p-6 shadow-xl max-w-sm w-full mx-4">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">マスター機材を削除しますか？</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">この操作は元に戻せません。</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">キャンセル</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md">削除する</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
