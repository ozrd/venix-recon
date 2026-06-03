import { getDatabase, saveDatabase } from './database'

export function getSetting(key: string): string | null {
  const db = getDatabase()
  const result = db.exec('SELECT value FROM settings WHERE key = ?', [key])
  const firstRow = result[0]
  if (!firstRow || firstRow.values.length === 0) {
    return null
  }
  const row = firstRow.values[0]
  if (!row) return null
  return row[0] as string
}

export function setSetting(key: string, value: string): void {
  const db = getDatabase()
  db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value])
  saveDatabase()
}
