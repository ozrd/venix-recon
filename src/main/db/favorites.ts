import { getDatabase, saveDatabase } from './database'

export interface Favorite {
  id: string
  label: string
  scanType: string
  input: string
  createdAt: string
}

export function getFavorites(): Favorite[] {
  const db = getDatabase()
  const result = db.exec(
    'SELECT id, label, scan_type, input, created_at FROM favorites ORDER BY created_at DESC'
  )
  const firstRow = result[0]
  if (!firstRow) {
    return []
  }
  return firstRow.values.map((row) => ({
    id: row[0] as string,
    label: row[1] as string,
    scanType: row[2] as string,
    input: row[3] as string,
    createdAt: row[4] as string
  }))
}

export function addFavorite(fav: {
  label: string
  scanType: string
  input: string
}): void {
  const db = getDatabase()
  const id = crypto.randomUUID()
  db.run(
    'INSERT INTO favorites (id, label, scan_type, input, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, fav.label, fav.scanType, fav.input, new Date().toISOString()]
  )
  saveDatabase()
}

export function removeFavorite(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM favorites WHERE id = ?', [id])
  saveDatabase()
}
