import Dexie from 'dexie'

export const db = new Dexie('EquipmentListDB')

db.version(1).stores({
  projects: '++id, name, shootingDate, createdAt, updatedAt',
  equipmentItems: '++id, projectId, category, order',
})

db.version(2).stores({
  projects: '++id, name, shootingDate, createdAt, updatedAt',
  equipmentItems: '++id, projectId, category, order',
  masterItems: '++id, category, name',
})

db.version(3).stores({
  projects: '++id, name, shootingDate, createdAt, updatedAt',
  equipmentItems: '++id, projectId, category, order',
  masterItems: '++id, category, name',
  supplierPresets: '++id, name',
})

// カテゴリ定義
export const CATEGORIES = [
  { code: 'b01', label: 'カメラ',       color: '#2563EB' },
  { code: 'b02', label: 'カメラアクセ', color: '#93C5FD' },
  { code: 'b03', label: 'レンズ',       color: '#EC4899' },
  { code: 'b04', label: 'レンズアクセ', color: '#FBCFE8' },
  { code: 'b05', label: 'モニター系',   color: '#DC2626' },
  { code: 'b06', label: '三脚/特機',    color: '#FCA5A5' },
  { code: 'b07', label: '照明',         color: '#D97706' },
  { code: 'b08', label: '音声',         color: '#7C3AED' },
  { code: 'b09', label: 'その他',       color: '#6B7280' },
]

export const getCategoryLabel = (code) =>
  CATEGORIES.find(c => c.code === code)?.label ?? code

export const getCategoryColor = (code) =>
  CATEGORIES.find(c => c.code === code)?.color ?? '#6B7280'

// Projects CRUD
export const createProject = (name, shootingDate, cinematographer = '', director = '') =>
  db.projects.add({ name, shootingDate, cinematographer, director, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })

export const updateProject = (id, changes) =>
  db.projects.update(id, { ...changes, updatedAt: new Date().toISOString() })

export const deleteProject = async (id) => {
  await db.equipmentItems.where('projectId').equals(id).delete()
  await db.projects.delete(id)
}

export const duplicateProject = async (sourceId) => {
  const source = await db.projects.get(sourceId)
  if (!source) return null
  const newId = await createProject(
    `${source.name} (コピー)`,
    source.shootingDate,
    source.cinematographer ?? '',
    source.director ?? '',
  )
  const items = await db.equipmentItems.where('projectId').equals(sourceId).toArray()
  for (const item of items) {
    const { id: _id, ...rest } = item
    await db.equipmentItems.add({ ...rest, projectId: newId, isChecked: false })
  }
  return newId
}

// EquipmentItems CRUD
export const createEquipmentItem = async (projectId, category) => {
  const siblings = await db.equipmentItems.where({ projectId, category }).toArray()
  const maxOrder = siblings.reduce((m, i) => Math.max(m, i.order ?? 0), -1)
  return db.equipmentItems.add({
    projectId, category, name: '',
    quantity: 1, unitPrice: 0, totalPrice: 0,
    supplier: '', isChecked: false, memo: '', order: maxOrder + 1,
  })
}

export const updateEquipmentItem = (id, changes) =>
  db.equipmentItems.update(id, changes)

export const deleteEquipmentItem = (id) => db.equipmentItems.delete(id)

// MasterItems CRUD
export const createMasterItem = (data) =>
  db.masterItems.add({
    category: data.category ?? 'b01',
    name: data.name ?? '',
    defaultUnitPrice: data.defaultUnitPrice ?? 0,
    defaultSupplier: data.defaultSupplier ?? '',
    memo: data.memo ?? '',
  })

export const updateMasterItem = (id, changes) => db.masterItems.update(id, changes)
export const deleteMasterItem = (id) => db.masterItems.delete(id)

// SupplierPresets CRUD
export const createSupplierPreset = (name) => db.supplierPresets.add({ name: name.trim() })
export const deleteSupplierPreset = (id) => db.supplierPresets.delete(id)

export const reorderItems = async (updates) => {
  await db.transaction('rw', db.equipmentItems, async () => {
    for (const { id, order, category } of updates) {
      await db.equipmentItems.update(id, { order, category })
    }
  })
}
