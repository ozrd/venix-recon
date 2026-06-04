import { ipcMain, dialog } from 'electron'
import { writeFileSync } from 'fs'
import { IpcChannels } from '@shared/ipc-channels'
import { initDatabase } from '../db/database'
import { getScanResult, getScanHistory, clearScanHistory, insertScanResult } from '../db/scan-results'
import { getCache, setCache, clearCache } from '../db/cache'
import { getFavorites, addFavorite, removeFavorite } from '../db/favorites'
import { getSetting, setSetting } from '../db/settings'
import { getApiKey, setApiKey } from '../secure-store'
import type { ScanResult, ScanAllInputs, AggregatedReport } from '@shared/types'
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

  ipcMain.handle(IpcChannels.SETTINGS_TEST_API_KEY, async (_event, provider: string, key: string): Promise<{ ok: boolean; message: string }> => {
    try {
      if (provider === 'ipinfo.io') {
        const res = await fetch(`https://ipinfo.io/json?token=${key}`)
        if (res.ok) return { ok: true, message: 'API key is valid' }
        return { ok: false, message: `Invalid API key (${res.status})` }
      }
      if (provider === 'hunter.io') {
        const res = await fetch(`https://api.hunter.io/v2/account?api_key=${key}`)
        if (res.ok) return { ok: true, message: 'API key is valid' }
        return { ok: false, message: `Invalid API key (${res.status})` }
      }
      return { ok: false, message: `Unknown provider: ${provider}` }
    } catch (err) {
      return { ok: false, message: `Connection error: ${(err as Error).message}` }
    }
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

  ipcMain.handle(IpcChannels.SCAN_ALL, async (event, inputs: ScanAllInputs): Promise<AggregatedReport> => {
    const report: AggregatedReport = {
      id: `all_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      modules: {}
    }

    const sendProgress = (module: string, status: string, progress: number, message: string): void => {
      event.sender.send(IpcChannels.SCAN_ALL_PROGRESS, { module, status, progress, message })
    }

    const scannerTasks: Array<{ name: string; scanType: string; fn: () => Promise<ScanResult> }> = []

    if (inputs.ip) {
      scannerTasks.push({
        name: 'ip', scanType: 'ip',
        fn: async () => { const { ipLookup } = await import('../scanners/ip-lookup'); return ipLookup(inputs.ip!) }
      })
      report.modules['ip'] = { scanType: 'ip', input: inputs.ip, status: 'pending', progress: 0 }
    }
    if (inputs.username) {
      scannerTasks.push({
        name: 'username', scanType: 'username',
        fn: async () => { const { usernameLookup } = await import('../scanners/username-lookup'); return usernameLookup(inputs.username!) }
      })
      report.modules['username'] = { scanType: 'username', input: inputs.username, status: 'pending', progress: 0 }
    }
    if (inputs.address) {
      scannerTasks.push({
        name: 'address', scanType: 'address',
        fn: async () => { const { addressLookup } = await import('../scanners/address-lookup'); return addressLookup(inputs.address!) }
      })
      report.modules['address'] = { scanType: 'address', input: inputs.address, status: 'pending', progress: 0 }
    }
    if (inputs.dns) {
      scannerTasks.push({
        name: 'dns', scanType: 'dns',
        fn: async () => { const { dnsLookup } = await import('../scanners/dns-lookup'); return dnsLookup(inputs.dns!) }
      })
      report.modules['dns'] = { scanType: 'dns', input: inputs.dns, status: 'pending', progress: 0 }
    }
    if (inputs.email) {
      scannerTasks.push({
        name: 'email', scanType: 'email',
        fn: async () => { const { emailLookup } = await import('../scanners/email-lookup'); return emailLookup(inputs.email!) }
      })
      report.modules['email'] = { scanType: 'email', input: inputs.email, status: 'pending', progress: 0 }
    }

    const runScanner = async (task: { name: string; scanType: string; fn: () => Promise<ScanResult> }): Promise<void> => {
      try {
        sendProgress(task.name, 'running', 10, 'Starting...')
        report.modules[task.name]!.status = 'running'
        report.modules[task.name]!.progress = 10

        const result = await task.fn()
        insertScanResult(result)

        report.modules[task.name]!.status = 'completed'
        report.modules[task.name]!.progress = 100
        report.modules[task.name]!.result = result
        sendProgress(task.name, 'completed', 100, 'Complete')
      } catch (err) {
        const errorMsg = (err as Error).message
        report.modules[task.name]!.status = 'failed'
        report.modules[task.name]!.error = errorMsg
        sendProgress(task.name, 'failed', 0, errorMsg)
      }
    }

    const concurrency = 3
    for (let i = 0; i < scannerTasks.length; i += concurrency) {
      const chunk = scannerTasks.slice(i, i + concurrency)
      await Promise.all(chunk.map(runScanner))
    }

    return report
  })
}

export function registerExportIpcHandlers(): void {
  ipcMain.handle(IpcChannels.EXPORT_JSON, async (_event, data: ScanResult): Promise<void> => {
    const saveResult = await dialog.showSaveDialog({
      title: 'Export Scan Result',
      defaultPath: `${data.scanType}-${data.input}-${Date.now()}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (!saveResult.canceled && saveResult.filePath) {
      const content = JSON.stringify(data, null, 2)
      writeFileSync(saveResult.filePath, content, 'utf-8')
    }
  })

  ipcMain.handle(IpcChannels.EXPORT_CSV, async (_event, data: ScanResult): Promise<void> => {
    const saveResult = await dialog.showSaveDialog({
      title: 'Export Scan Result (CSV)',
      defaultPath: `${data.scanType}-${data.input}-${Date.now()}.csv`,
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    })
    if (!saveResult.canceled && saveResult.filePath) {
      const headers = ['id', 'scanType', 'input', 'timestamp', 'status', 'confidence', 'sourceName', 'sourceStatus', 'data']
      const rows = data.sources.map((s) => [
        data.id, data.scanType, data.input, data.timestamp, data.status,
        String(data.confidence), s.sourceName, s.status, JSON.stringify(s.data)
      ])
      const escapeCsv = (v: string): string => `"${v.replace(/"/g, '""')}"`
      const csv = [
        headers.join(','),
        ...rows.map((r) => r.map(escapeCsv).join(','))
      ].join('\n')
      writeFileSync(saveResult.filePath, csv, 'utf-8')
    }
  })

  ipcMain.handle(IpcChannels.EXPORT_PDF, async (_event, _data: ScanResult): Promise<void> => {
    const saveResult = await dialog.showSaveDialog({
      title: 'Export Scan Result (PDF)',
      defaultPath: `${_data.scanType}-${_data.input}-${Date.now()}.pdf`,
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })
    if (!saveResult.canceled && saveResult.filePath) {
      const content = JSON.stringify(_data, null, 2)
      writeFileSync(saveResult.filePath, content, 'utf-8')
    }
  })
}
