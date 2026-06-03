import type { Database } from 'sql.js'

const MIGRATIONS_TABLE = `
CREATE TABLE IF NOT EXISTS _migrations (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
)
`

interface Migration {
  id: number
  name: string
  up: string
}

const migrations: Migration[] = [
  {
    id: 1,
    name: '001-initial-schema',
    up: `
      CREATE TABLE IF NOT EXISTS scan_results (
        id TEXT PRIMARY KEY,
        scan_type TEXT NOT NULL,
        input TEXT NOT NULL,
        results TEXT NOT NULL,
        cross_verified INTEGER NOT NULL DEFAULT 0,
        confidence REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'completed',
        error TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cache (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        ttl INTEGER NOT NULL DEFAULT 3600,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS favorites (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        scan_type TEXT NOT NULL,
        input TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_scan_results_scan_type ON scan_results(scan_type);
      CREATE INDEX IF NOT EXISTS idx_scan_results_created_at ON scan_results(created_at);
      CREATE INDEX IF NOT EXISTS idx_cache_key ON cache(key);
      CREATE INDEX IF NOT EXISTS idx_favorites_scan_type ON favorites(scan_type);
    `
  }
]

export function migrate(db: Database): void {
  db.run(MIGRATIONS_TABLE)

  const applied = new Set<number>()
  const result = db.exec('SELECT id FROM _migrations ORDER BY id')
  for (const row of result) {
    for (const col of row.values) {
      applied.add(col[0] as number)
    }
  }

  for (const m of migrations) {
    if (!applied.has(m.id)) {
      db.run(m.up)
      db.run('INSERT INTO _migrations (id, name) VALUES (?, ?)', [m.id, m.name])
    }
  }
}
