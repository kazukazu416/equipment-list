import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, createProject, deleteProject, duplicateProject } from '../db'

export default function ProjectList({ onSelect, onOpenMaster }) {
  const projects = useLiveQuery(() => db.projects.orderBy('createdAt').reverse().toArray(), [])
  const [form, setForm] = useState({ name: '', date: '', cinematographer: '', director: '' })
  const [showForm, setShowForm] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    const id = await createProject(form.name.trim(), form.date, form.cinematographer.trim(), form.director.trim())
    setForm({ name: '', date: '', cinematographer: '', director: '' })
    setShowForm(false)
    onSelect(id)
  }

  const handleDuplicate = async (e, project) => {
    e.stopPropagation()
    await duplicateProject(project.id)
  }

  const handleDelete = async (id) => {
    await deleteProject(id)
    setDeleteConfirm(null)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#161616]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">案件一覧</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenMaster}
              className="px-3 py-1.5 border border-gray-200 dark:border-[#333] text-gray-500 dark:text-gray-400 hover:bg-white dark:hover:bg-[#222] text-xs font-medium rounded-lg transition-colors"
            >
              機材マスター
            </button>
            <button
              onClick={() => setShowForm(v => !v)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              ＋ 新規案件
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="mb-6 p-5 bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#2a2a2a] rounded-xl space-y-3">
            <div className="flex gap-3 flex-wrap">
              <input
                autoFocus
                type="text"
                placeholder="案件名（例: MV）*"
                value={form.name}
                onChange={e => setField('name', e.target.value)}
                required
                className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="date"
                value={form.date}
                onChange={e => setField('date', e.target.value)}
                className="px-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 min-w-[160px] relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">cinematographer</span>
                <input
                  type="text"
                  value={form.cinematographer}
                  onChange={e => setField('cinematographer', e.target.value)}
                  className="w-full pl-28 pr-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="name"
                />
              </div>
              <div className="flex-1 min-w-[160px] relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">director</span>
                <input
                  type="text"
                  value={form.director}
                  onChange={e => setField('director', e.target.value)}
                  className="w-full pl-16 pr-3 py-2 text-sm border border-gray-300 dark:border-[#444] rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="name"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors">
                作成
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                キャンセル
              </button>
            </div>
          </form>
        )}

        {projects?.length === 0 && (
          <div className="text-center py-20 text-gray-300 dark:text-gray-700">
            <p className="text-sm font-medium">案件がまだありません</p>
            <p className="text-xs mt-1">「＋ 新規案件」から作成してください</p>
          </div>
        )}

        <div className="space-y-2">
          {projects?.map(p => (
            <div
              key={p.id}
              className="group flex items-center justify-between px-5 py-4 bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#2a2a2a] rounded-xl hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-sm transition-all cursor-pointer"
              onClick={() => onSelect(p.id)}
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{p.name}</div>
                <div className="flex gap-3 mt-0.5 flex-wrap">
                  {p.shootingDate && (
                    <span className="text-xs text-gray-400 dark:text-gray-500">{p.shootingDate}</span>
                  )}
                  {p.cinematographer && (
                    <span className="text-xs text-gray-400 dark:text-gray-500">cinematographer: {p.cinematographer}</span>
                  )}
                  {p.director && (
                    <span className="text-xs text-gray-400 dark:text-gray-500">director: {p.director}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-3">
                <button
                  onClick={e => handleDuplicate(e, p)}
                  className="px-2.5 py-1 text-xs text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 border border-gray-200 dark:border-[#333] rounded-lg hover:border-blue-300 transition-colors"
                  title="案件を複製"
                >
                  複製
                </button>
                <button
                  onClick={e => { e.stopPropagation(); setDeleteConfirm(p.id) }}
                  className="px-2.5 py-1 text-xs text-gray-400 hover:text-red-500 dark:text-gray-600 dark:hover:text-red-400 rounded-lg transition-colors"
                >
                  削除
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-[#252525] border border-gray-200 dark:border-[#333] rounded-lg p-6 shadow-xl max-w-sm w-full mx-4">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">案件を削除しますか？</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">この操作は元に戻せません。機材リストもすべて削除されます。</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900">キャンセル</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md">削除する</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
