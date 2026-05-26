import { useState } from 'react'
import ProjectList from './components/ProjectList'
import EquipmentList from './components/EquipmentList'
import MasterList from './components/MasterList'
import { useTheme } from './hooks/useTheme'

export default function App() {
  const { dark, toggle } = useTheme()
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [showMaster, setShowMaster] = useState(false)

  if (selectedProjectId) {
    return (
      <EquipmentList
        projectId={selectedProjectId}
        onBack={() => setSelectedProjectId(null)}
        dark={dark}
        onToggleTheme={toggle}
      />
    )
  }

  if (showMaster) {
    return (
      <MasterList
        onBack={() => setShowMaster(false)}
        dark={dark}
        onToggleTheme={toggle}
      />
    )
  }

  return (
    <div className="relative">
      <button
        onClick={toggle}
        className="fixed top-4 right-4 z-50 w-9 h-9 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 rounded-md hover:bg-gray-100 dark:hover:bg-[#2a2a2a] border border-gray-200 dark:border-[#333] bg-white dark:bg-[#252525]"
        title={dark ? 'ライトモードに切替' : 'ダークモードに切替'}
      >
        {dark ? '☀️' : '🌙'}
      </button>
      <ProjectList onSelect={setSelectedProjectId} onOpenMaster={() => setShowMaster(true)} />
    </div>
  )
}
