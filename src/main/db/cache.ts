import { getDatabase, saveDatabase } from './database'
import { getSetting } from './settings'

function getDefaultTtl(): number {
  const val = getSetting('cache_ttl')
  if (val) {
    const parsed = parseInt(val, 10)
    if (!isNaN(parsed) && parsed > 0) return parsed
  }
  return 3600
}

export function getCache(key: string): unknown | null {
  const db = getDatabase()
  const result = db.exec(
    'SELECT value, ttl, created_at FROM cache WHERE key = ?',
    [key]
  )
  const firstRow = result[0]
  if (!firstRow || firstRow.values.length === 0) {
    return null
  }

  const row = firstRow.values[0]
  if (!row) return null

  const value = row[0] as string
  const ttl = row[1] as number
  const createdAt = new Date(row[2] as string).getTime()
  const now = Date.now()

  if (now - createdAt > ttl * 1000) {
    db.run('DELETE FROM cache WHERE key = ?', [key])
    saveDatabase()
    return null
  }

  return JSON.parse(value)
}

export function setCache(key: string, value: unknown, ttl?: number): void {
  const db = getDatabase()
  const resolvedTtl = ttl ?? getDefaultTtl()
  db.run(
    'INSERT OR REPLACE INTO cache (key, value, ttl, created_at) VALUES (?, ?, ?, ?)',
    [key, JSON.stringify(value), resolvedTtl, new Date().toISOString()]
  )
  saveDatabase()
}

export function clearCache(): void {
  const db = getDatabase()
  db.run('DELETE FROM cache')
  saveDatabase()
}
