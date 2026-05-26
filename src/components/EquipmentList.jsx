import { useState, useMemo, useCallback } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { db, CATEGORIES, createEquipmentItem, updateEquipmentItem, reorderItems, updateProject } from '../db'
import CategorySection from './CategorySection'
import ItemForm from './ItemForm'
import SupplierSummary from './SupplierSummary'
import { exportCSV, exportPDF } from '../utils/export'

// クリックで編集できるメタフィールド（カメラマン・監督名）
function ProjectMetaField({ label, placeholder, value, onSave }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  const commit = () => {
    onSave(draft.trim())
    setEditing(false)
  }

  if (editing) {
    return (
      <span className="flex items-center gap-1">
        <span className="text-xs">{label}</span>
        <input
          autoFocus
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setDraft(value); setEditing(false) } }}
          className="text-xs px-1.5 py-0.5 border border-blue-400 rounded bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none w-28"
          placeholder={placeholder}
        />
      </span>
    )
  }

  return (
    <button
      onClick={() => { setDraft(value); setEditing(true) }}
      className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 flex items-center gap-0.5"
      title={`${placeholder}を編集`}
    >
      <span>{label}</span>
      <span>{value || <span className="italic opacity-50">{placeholder}</span>}</span>
    </button>
  )
}

export default function EquipmentList({ projectId, onBack, dark, onToggleTheme }) {
  const project = useLiveQuery(() => db.projects.get(projectId), [projectId])
  const rawItems = useLiveQuery(
    () => db.equipmentItems.where('projectId').equals(projectId).toArray(),
    [projectId]
  )
  const supplierPresets = useLiveQuery(() => db.supplierPresets.orderBy('name').toArray(), [])

  // カテゴリ表示順（ユーザーが並び替えた順）
  const [catOrder, setCatOrder] = useState(() => CATEGORIES.map(c => c.code))
  const [editingItem, setEditingItem] = useState(null)  // nullなら非表示, 'new'なら新規, objectなら編集
  const [newItemCategory, setNewItemCategory] = useState('b01')
  const [activeId, setActiveId] = useState(null)
  const [pdfLoading, setPdfLoading] = useState(false)

  const handleExportPDF = useCallback(async () => {
    if (pdfLoading || !project) return
    setPdfLoading(true)
    try {
      await exportPDF(project, rawItems ?? [])
    } finally {
      setPdfLoading(false)
    }
  }, [project, rawItems, pdfLoading])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  // カテゴリ別にアイテムを整理（order順）
  const itemsByCategory = useMemo(() => {
    if (!rawItems) return {}
    const map = {}
    for (const item of rawItems) {
      if (!map[item.category]) map[item.category] = []
      map[item.category].push(item)
    }
    for (const cat of Object.keys(map)) {
      map[cat].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    }
    return map
  }, [rawItems])

  // アイテムがあるカテゴリのみ表示（catOrder順）
  const visibleCategories = catOrder.filter(c =>
    CATEGORIES.find(cat => cat.code === c) && (itemsByCategory[c]?.length > 0)
  )

  const handleAddItem = (category) => {
    setNewItemCategory(category)
    setEditingItem('new')
  }

  const handleSaveItem = async (formData) => {
    if (editingItem === 'new') {
      const id = await createEquipmentItem(projectId, formData.category)
      await updateEquipmentItem(id, {
        name: formData.name,
        quantity: formData.quantity,
        unitPrice: formData.unitPrice,
        totalPrice: formData.totalPrice,
        supplier: formData.supplier,
        memo: formData.memo,
        category: formData.category,
      })
    } else {
      await updateEquipmentItem(editingItem.id, {
        name: formData.name,
        quantity: formData.quantity,
        unitPrice: formData.unitPrice,
        totalPrice: formData.totalPrice,
        supplier: formData.supplier,
        memo: formData.memo,
        category: formData.category,
      })
    }
    setEditingItem(null)
  }

  const handleDragStart = ({ active }) => setActiveId(active.id)

  const handleDragEnd = async ({ active, over }) => {
    setActiveId(null)
    if (!over || active.id === over.id) return

    const activeIdStr = String(active.id)
    const overIdStr = String(over.id)

    // カテゴリの並び替え
    if (activeIdStr.startsWith('cat-') && overIdStr.startsWith('cat-')) {
      const from = activeIdStr.replace('cat-', '')
      const to = overIdStr.replace('cat-', '')
      setCatOrder(prev => {
        const oldIdx = prev.indexOf(from)
        const newIdx = prev.indexOf(to)
        return arrayMove(prev, oldIdx, newIdx)
      })
      return
    }

    // アイテムの並び替え（同カテゴリ内 or カテゴリ間）
    if (!activeIdStr.startsWith('cat-') && !overIdStr.startsWith('cat-')) {
      const activeItem = rawItems?.find(i => i.id === active.id)
      const overItem = rawItems?.find(i => i.id === over.id)
      if (!activeItem || !overItem) return

      if (activeItem.category === overItem.category) {
        // 同カテゴリ内並び替え
        const catItems = [...(itemsByCategory[activeItem.category] ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        const oldIdx = catItems.findIndex(i => i.id === active.id)
        const newIdx = catItems.findIndex(i => i.id === over.id)
        const reordered = arrayMove(catItems, oldIdx, newIdx)
        await reorderItems(reordered.map((item, idx) => ({ id: item.id, order: idx, category: item.category })))
      } else {
        // カテゴリ間移動
        const targetCat = overItem.category
        const catItems = [...(itemsByCategory[targetCat] ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        const overIdx = catItems.findIndex(i => i.id === over.id)
        const updates = []
        updates.push({ id: active.id, order: overIdx, category: targetCat })
        catItems.forEach((item, idx) => {
          if (item.id !== active.id) {
            updates.push({ id: item.id, order: idx >= overIdx ? idx + 1 : idx, category: item.category })
          }
        })
        await reorderItems(updates)
      }
    }
  }

  const catSortableIds = visibleCategories.map(c => `cat-${c}`)

  if (!project) return <div className="p-8 text-gray-400">読み込み中...</div>

  const allItems = rawItems ?? []

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#1A1A1A] flex flex-col">
      {/* ヘッダー */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#1E1E1E] border-b border-gray-200 dark:border-[#2a2a2a]">
        <div className="flex items-center gap-3 px-5 h-16">
          <button
            onClick={onBack}
            className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 flex items-center gap-1 shrink-0"
          >
            ← 一覧
          </button>
          <div className="h-4 w-px bg-gray-200 dark:bg-[#333]" />
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-gray-900 dark:text-gray-100 truncate leading-tight">{project.name}</h1>
            <div className="flex items-center gap-3 flex-wrap mt-0.5">
              {project.shootingDate && (
                <span className="text-xs text-gray-400 dark:text-gray-500">{project.shootingDate}</span>
              )}
              <ProjectMetaField
                label="cinematographer:"
                placeholder="cinematographer"
                value={project.cinematographer ?? ''}
                onSave={v => updateProject(projectId, { cinematographer: v })}
              />
              <ProjectMetaField
                label="director:"
                placeholder="director"
                value={project.director ?? ''}
                onSave={v => updateProject(projectId, { director: v })}
              />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => exportCSV(project, allItems)}
              className="px-3 py-1.5 text-xs border border-gray-200 dark:border-[#333] rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-[#2a2a2a] hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              CSV
            </button>
            <button
              onClick={handleExportPDF}
              disabled={pdfLoading}
              className="px-3 py-1.5 text-xs border border-gray-200 dark:border-[#333] rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-[#2a2a2a] hover:text-gray-700 dark:hover:text-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {pdfLoading ? '生成中…' : 'PDF'}
            </button>
            <button
              onClick={() => { setNewItemCategory('b01'); setEditingItem('new') }}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              ＋ 機材追加
            </button>
            <button
              onClick={onToggleTheme}
              className="w-8 h-8 flex items-center justify-center text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2a2a2a] text-sm"
              title={dark ? 'ライトモードに切替' : 'ダークモードに切替'}
            >
              {dark ? '☀' : '☾'}
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 gap-4 p-4 min-h-0">
        {/* メインテーブルエリア */}
        <div className="flex-1 min-w-0 overflow-x-auto">
          {/* テーブルヘッダー */}
          <div className="bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#2a2a2a] rounded-t-xl">
            <table className="w-full table-fixed">
              <colgroup>
                <col style={{ width: '32px' }} />
                <col style={{ width: '8px' }} />
                <col style={{ width: '36px' }} />
                <col />
                <col style={{ width: '60px' }} />
                <col style={{ width: '90px' }} />
                <col style={{ width: '90px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '44px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-gray-100 dark:border-[#2a2a2a]" style={{ height: '34px' }}>
                  <th className="w-8" />
                  <th className="w-2" />
                  <th className="px-2 text-center">
                    <span className="text-xs text-gray-300 dark:text-gray-600">✓</span>
                  </th>
                  <th className="px-3 text-left text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">機材名</th>
                  <th className="px-3 text-right text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">数量</th>
                  <th className="px-3 text-right text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">単価</th>
                  <th className="px-3 text-right text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">金額</th>
                  <th className="px-3 text-left text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">発注先</th>
                  <th className="px-3 text-left text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">メモ</th>
                  <th className="w-12" />
                </tr>
              </thead>
            </table>
          </div>

          {/* DnDエリア */}
          <div className="bg-white dark:bg-[#1E1E1E] border border-t-0 border-gray-200 dark:border-[#2a2a2a] rounded-b-xl overflow-hidden">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={catSortableIds} strategy={verticalListSortingStrategy}>
                {visibleCategories.map(cat => (
                  <CategorySection
                    key={cat}
                    category={cat}
                    items={itemsByCategory[cat] ?? []}
                    onEdit={setEditingItem}
                    onAddItem={handleAddItem}
                    supplierPresets={(supplierPresets ?? []).map(p => p.name)}
                  />
                ))}
              </SortableContext>
            </DndContext>

            {allItems.length === 0 && (
              <div className="py-20 text-center text-gray-400 dark:text-gray-600">
                <p className="text-sm font-medium">機材がまだありません</p>
                <p className="text-xs mt-1 text-gray-300 dark:text-gray-700">「＋ 機材追加」から追加してください</p>
              </div>
            )}
          </div>
        </div>

        {/* 右サイドバー（発注先サマリー） */}
        <div className="w-56 flex-shrink-0">
          <SupplierSummary items={allItems} />
        </div>
      </div>

      {/* 機材フォームパネル */}
      {editingItem !== null && (
        <ItemForm
          item={editingItem === 'new' ? { category: newItemCategory } : editingItem}
          onSave={handleSaveItem}
          onCancel={() => setEditingItem(null)}
        />
      )}
    </div>
  )
}
