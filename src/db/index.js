const DB_NAME     = 'equipment_base'
const DB_VERSION  = 4
const EQ_STORE    = 'equipment'
const TASKS_STORE = 'tasks'
const NOTES_STORE = 'notes'
const PACKS_STORE = 'packs'

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)

    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains(EQ_STORE)) {
        db.createObjectStore(EQ_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(TASKS_STORE)) {
        const ts = db.createObjectStore(TASKS_STORE, { keyPath: 'id' })
        ts.createIndex('date', 'date', { unique: false })
      }
      if (!db.objectStoreNames.contains(NOTES_STORE)) {
        db.createObjectStore(NOTES_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(PACKS_STORE)) {
        db.createObjectStore(PACKS_STORE, { keyPath: 'id' })
      }
    }

    req.onsuccess = (e) => resolve(e.target.result)
    req.onerror   = (e) => reject(e.target.error)
  })
}

/* ─── helpers ─── */
function tx(db, store, mode, fn) {
  return new Promise((resolve, reject) => {
    const s   = db.transaction(store, mode).objectStore(store)
    const req = fn(s)
    req.onsuccess = () => resolve(req.result)
    req.onerror   = () => reject(req.error)
  })
}

function readWrite(db, store, { id, merge }) {
  return new Promise((resolve, reject) => {
    const s      = db.transaction(store, 'readwrite').objectStore(store)
    const getReq = s.get(id)
    getReq.onsuccess = () => {
      const putReq = s.put(merge(getReq.result))
      putReq.onsuccess = () => resolve()
      putReq.onerror   = () => reject(putReq.error)
    }
    getReq.onerror = () => reject(getReq.error)
  })
}

/* ─── Equipment ─── */
export async function getAllEquipment() {
  const db = await openDB()
  return tx(db, EQ_STORE, 'readonly', s => s.getAll())
}

export async function addEquipment(item) {
  const db = await openDB()
  return tx(db, EQ_STORE, 'readwrite', s => s.add(item))
}

export async function updateEquipment(id, updates) {
  const db = await openDB()
  return readWrite(db, EQ_STORE, { id, merge: cur => ({ ...cur, ...updates }) })
}

export async function deleteEquipment(id) {
  const db = await openDB()
  return tx(db, EQ_STORE, 'readwrite', s => s.delete(id))
}

/* ─── Tasks ─── */
export async function getAllTasks() {
  const db = await openDB()
  return tx(db, TASKS_STORE, 'readonly', s => s.getAll())
}

export async function getTasksByDate(date) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const req = db.transaction(TASKS_STORE, 'readonly')
      .objectStore(TASKS_STORE).index('date').getAll(date)
    req.onsuccess = () => resolve(req.result)
    req.onerror   = () => reject(req.error)
  })
}

export async function addTask(task) {
  const db = await openDB()
  return tx(db, TASKS_STORE, 'readwrite', s => s.add(task))
}

export async function updateTask(id, updates) {
  const db = await openDB()
  return readWrite(db, TASKS_STORE, { id, merge: cur => ({ ...cur, ...updates }) })
}

export async function deleteTask(id) {
  const db = await openDB()
  return tx(db, TASKS_STORE, 'readwrite', s => s.delete(id))
}

export async function toggleTaskComplete(id) {
  const db = await openDB()
  return readWrite(db, TASKS_STORE, { id, merge: cur => ({ ...cur, completed: !cur.completed }) })
}

/* ─── Notes ─── */
export async function getAllNotes() {
  const db = await openDB()
  return tx(db, NOTES_STORE, 'readonly', s => s.getAll())
}

export async function addNote(note) {
  const db = await openDB()
  return tx(db, NOTES_STORE, 'readwrite', s => s.add(note))
}

export async function updateNote(id, updates) {
  const db = await openDB()
  return readWrite(db, NOTES_STORE, { id, merge: cur => ({ ...cur, ...updates }) })
}

export async function deleteNote(id) {
  const db = await openDB()
  return tx(db, NOTES_STORE, 'readwrite', s => s.delete(id))
}

/* ─── Packs ─── */
export async function getAllPacks() {
  const db = await openDB()
  return tx(db, PACKS_STORE, 'readonly', s => s.getAll())
}

export async function addPack(pack) {
  const db = await openDB()
  return tx(db, PACKS_STORE, 'readwrite', s => s.add(pack))
}

export async function updatePack(id, updates) {
  const db = await openDB()
  return readWrite(db, PACKS_STORE, { id, merge: cur => ({ ...cur, ...updates }) })
}

export async function deletePack(id) {
  const db = await openDB()
  return tx(db, PACKS_STORE, 'readwrite', s => s.delete(id))
}

export async function toggleItemPacked(packId, equipmentId) {
  const db = await openDB()
  return readWrite(db, PACKS_STORE, {
    id: packId,
    merge: cur => ({
      ...cur,
      items: cur.items.map(i =>
        i.equipmentId === equipmentId ? { ...i, packed: !i.packed } : i
      ),
    }),
  })
}

/* cursor 遍历做全文匹配 */
export async function searchNotes(keyword) {
  const db = await openDB()
  const kw = keyword.toLowerCase()
  return new Promise((resolve, reject) => {
    const results = []
    const req = db.transaction(NOTES_STORE, 'readonly')
      .objectStore(NOTES_STORE).openCursor()
    req.onsuccess = (e) => {
      const cursor = e.target.result
      if (cursor) {
        const n = cursor.value
        if (
          n.title.toLowerCase().includes(kw) ||
          n.content.toLowerCase().includes(kw) ||
          (n.category ?? '').includes(kw)
        ) results.push(n)
        cursor.continue()
      } else {
        resolve(results)
      }
    }
    req.onerror = () => reject(req.error)
  })
}
