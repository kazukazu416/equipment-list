import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import EquipmentRow from './EquipmentRow'
import { getCategoryColor, getCategoryLabel } from '../db'

export default function CategorySection({ category, items, onEdit, onAddItem, supplierPresets = [] }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `cat-${category}` })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  const color = getCategoryColor(category)
  const label = getCategoryLabel(category)
  const itemIds = items.map(i => i.id)

  return (
    <div ref={setNodeRef} style={style}>
      {/* カテゴリセクションラベル */}
      <div className="flex items-center gap-2 px-4 pt-4 pb-1.5 select-none">
        <span
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-gray-200 dark:text-gray-700 hover:text-gray-400 dark:hover:text-gray-500 text-sm leading-none"
          title="カテゴリを並び替え"
        >
          ⠿
        </span>
        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
        <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{label}</span>
        <span className="text-[11px] text-gray-300 dark:text-gray-700">{items.length}</span>
        <div className="flex-1 h-px bg-gray-100 dark:bg-[#252525] ml-1" />
        <button
          onClick={() => onAddItem(category)}
          className="text-[11px] px-2 py-0.5 text-blue-500 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
        >
          ＋ 追加
        </button>
      </div>

      {/* 機材行 */}
      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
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
          <tbody>
            {items.map(item => (
              <EquipmentRow key={item.id} item={item} onEdit={onEdit} catColor={color} supplierPresets={supplierPresets} />
            ))}
          </tbody>
        </table>
      </SortableContext>
    </div>
  )
}
