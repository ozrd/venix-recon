import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { createLogger } from '../logger'
import { migrate } from './migrations'

const logger = createLogger('database')

let db: SqlJsDatabase | null = null
let dbPath: string = ''

function getDbPath(): string {
  const userDataPath = app.getPath('userData')
  const dir = join(userDataPath, 'data')
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  return join(dir, 'venix-recon.db')
}

export async function initDatabase(): Promise<SqlJsDatabase> {
  if (db) {
    return db
  }

  const SQL = await initSqlJs()
  dbPath = getDbPath()
  logger.info({ dbPath }, 'Initializing database')

  let buffer: Buffer | null = null
  if (existsSync(dbPath)) {
    buffer = readFileSync(dbPath)
  }

  db = new SQL.Database(buffer)
  db.run('PRAGMA journal_mode=WAL')
  db.run('PRAGMA foreign_keys=ON')

  migrate(db)

  logger.info('Database initialized successfully')
  return db
}

export function getDatabase(): SqlJsDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

export function saveDatabase(): void {
  if (!db || !dbPath) {
    return
  }
  const data = db.export()
  const buffer = Buffer.from(data)
  writeFileSync(dbPath, buffer)
}

export function closeDatabase(): void {
  if (db) {
    saveDatabase()
    db.close()
    db = null
    logger.info('Database closed')
  }
}
