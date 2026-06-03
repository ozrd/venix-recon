import { ipcMain, dialog } from 'electron'
import { writeFileSync } from 'fs'
import { IpcChannels } from '@shared/ipc-channels'
import { initDatabase } from '../db/database'
import { getScanResult, getScanHistory, clearScanHistory, insertScanResult } from '../db/scan-results'
import { getCache, setCache, clearCache } from '../db/cache'
import { getFavorites, addFavorite, removeFavorite } from '../db/favorites'
import { getSetting, setSetting } from '../db/settings'
import { getApiKey, setApiKey } from '../secure-store'
import type { ScanResult } from '@shared/types'
import { createLogger } from '../logger'

const logger = createLogger('ipc-handlers')

export function registerIpcHandlers(): void {
  logger.info('Registering IPC handlers')
  initDatabase()

  ipcMain.handle(IpcChannels.DB_GET_SCAN_RESULT, async (_event, id: string): Promise<ScanResult | null> => {
    return getScanResult(id)
  })

  ipcMain.handle(IpcChannels.DB_GET_HISTORY, async (): Promise<ScanResult[]> => {
    return getScanHistory()
  })

  ipcMain.handle(IpcChannels.DB_CLEAR_HISTORY, async (): Promise<void> => {
    clearScanHistory()
  })

  ipcMain.handle(IpcChannels.DB_GET_FAVORITES, async () => {
    return getFavorites()
  })

  ipcMain.handle(IpcChannels.DB_ADD_FAVORITE, async (_event, item: { label: string; scanType: string; input: string }) => {
    addFavorite(item)
  })

  ipcMain.handle(IpcChannels.DB_REMOVE_FAVORITE, async (_event, id: string) => {
    removeFavorite(id)
  })

  ipcMain.handle(IpcChannels.SETTINGS_GET, async (_event, key: string): Promise<string | null> => {
    return getSetting(key)
  })

  ipcMain.handle(IpcChannels.SETTINGS_SET, async (_event, key: string, value: string): Promise<void> => {
    setSetting(key, value)
  })

  ipcMain.handle(IpcChannels.SETTINGS_GET_API_KEY, async (_event, provider: string): Promise<string | null> => {
    return getApiKey(provider)
  })

  ipcMain.handle(IpcChannels.SETTINGS_SET_API_KEY, async (_event, provider: string, key: string): Promise<void> => {
    setApiKey(provider, key)
  })

  ipcMain.handle(IpcChannels.CACHE_GET, async (_event, key: string): Promise<unknown | null> => {
    return getCache(key)
  })

  ipcMain.handle(IpcChannels.CACHE_SET, async (_event, key: string, value: unknown, ttl?: number): Promise<void> => {
    setCache(key, value, ttl)
  })

  ipcMain.handle(IpcChannels.CACHE_CLEAR, async (): Promise<void> => {
    clearCache()
  })
}

export function registerScanIpcHandlers(): void {
  ipcMain.handle(IpcChannels.SCAN_IP, async (_event, input: string): Promise<ScanResult> => {
    const { ipLookup } = await import('../scanners/ip-lookup')
    const scanResult = await ipLookup(input)
    insertScanResult(scanResult)
    return scanResult
  })

  ipcMain.handle(IpcChannels.SCAN_USERNAME, async (_event, input: string): Promise<ScanResult> => {
    const { usernameLookup } = await import('../scanners/username-lookup')
    const scanResult = await usernameLookup(input)
    insertScanResult(scanResult)
    return scanResult
  })

  ipcMain.handle(IpcChannels.SCAN_ADDRESS, async (_event, input: string): Promise<ScanResult> => {
    const { addressLookup } = await import('../scanners/address-lookup')
    const scanResult = await addressLookup(input)
    insertScanResult(scanResult)
    return scanResult
  })

  ipcMain.handle(IpcChannels.SCAN_DNS, async (_event, input: string): Promise<ScanResult> => {
    const { dnsLookup } = await import('../scanners/dns-lookup')
    const scanResult = await dnsLookup(input)
    insertScanResult(scanResult)
    return scanResult
  })

  ipcMain.handle(IpcChannels.SCAN_EMAIL, async (_event, input: string): Promise<ScanResult> => {
    const { emailLookup } = await import('../scanners/email-lookup')
    const scanResult = await emailLookup(input)
    insertScanResult(scanResult)
    return scanResult
  })
}

export function registerExportIpcHandlers(): void {
  ipcMain.handle(IpcChannels.EXPORT_JSON, async (_event, data: ScanResult): Promise<void> => {
    const result = await dialog.showSaveDialog({
      title: 'Export Scan Result',
      defaultPath: `${data.scanType}-${data.input}-${Date.now()}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (!result.canceled && result.filePath) {
      const content = JSON.stringify(data, null, 2)
      writeFileSync(result.filePath, content, 'utf-8')
    }
  })

  ipcMain.handle(IpcChannels.EXPORT_PDF, async (_event, _data: ScanResult): Promise<void> => {
    const result = await dialog.showSaveDialog({
      title: 'Export Scan Result (PDF)',
      defaultPath: `${_data.scanType}-${_data.input}-${Date.now()}.pdf`,
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })
    if (!result.canceled && result.filePath) {
      const content = JSON.stringify(_data, null, 2)
      writeFileSync(result.filePath, content, 'utf-8')
    }
  })
}
