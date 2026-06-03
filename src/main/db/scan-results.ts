import { getDatabase, saveDatabase } from './database'
import type { ScanResult } from '@shared/types'

export function insertScanResult(result: ScanResult): void {
  const db = getDatabase()
  db.run(
    `INSERT OR REPLACE INTO scan_results 
     (id, scan_type, input, results, cross_verified, confidence, status, error, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      result.id,
      result.scanType,
      result.input,
      JSON.stringify(result),
      result.crossVerified ? 1 : 0,
      result.confidence,
      result.status,
      result.error ?? null,
      result.timestamp
    ]
  )
  saveDatabase()
}

export function getScanResult(id: string): ScanResult | null {
  const db = getDatabase()
  const result = db.exec('SELECT results FROM scan_results WHERE id = ?', [id])
  const firstRow = result[0]
  if (!firstRow || firstRow.values.length === 0) {
    return null
  }
  const row = firstRow.values[0]
  if (!row) return null
  return JSON.parse(row[0] as string) as ScanResult
}

export function getScanHistory(limit = 50, offset = 0): ScanResult[] {
  const db = getDatabase()
  const result = db.exec(
    'SELECT results FROM scan_results ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [limit, offset]
  )
  const firstRow = result[0]
  if (!firstRow) {
    return []
  }
  return firstRow.values.map((row) => {
    const val = row[0]
    return JSON.parse(val as string) as ScanResult
  })
}

export function clearScanHistory(): void {
  const db = getDatabase()
  db.run('DELETE FROM scan_results')
  saveDatabase()
}
