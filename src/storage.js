// Local-only persistence: board list + board contents live in IndexedDB
// (images are stored as data URLs, which can be too big for localStorage).

const DB_NAME = 'scribbly'
const DB_VERSION = 1
let dbPromise

function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('boards')) db.createObjectStore('boards', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('data')) db.createObjectStore('data')
      }
      req.onsuccess = () => {
        const db = req.result
        // let other tabs upgrade/delete the database instead of blocking them
        db.onversionchange = () => {
          db.close()
          dbPromise = null
        }
        resolve(db)
      }
      req.onerror = () => reject(req.error)
    })
  }
  return dbPromise
}

function run(store, mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode)
        const req = fn(tx.objectStore(store))
        tx.oncomplete = () => resolve(req ? req.result : undefined)
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
      }),
  )
}

export const listBoards = () => run('boards', 'readonly', (s) => s.getAll())
export const putBoard = (board) => run('boards', 'readwrite', (s) => s.put(board))
export const loadData = (id) => run('data', 'readonly', (s) => s.get(id))
export const saveData = (id, data) => run('data', 'readwrite', (s) => s.put(data, id))
export const removeBoard = (id) =>
  Promise.all([run('boards', 'readwrite', (s) => s.delete(id)), run('data', 'readwrite', (s) => s.delete(id))])

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))
