import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannels } from '@shared/ipc-channels'
import type { ScanResult, ScanProgress, ScanAllInputs, AggregatedReport } from '@shared/types'

export interface ElectronAPI {
  scan: {
    ip: (input: string) => Promise<ScanResult>
    username: (input: string) => Promise<ScanResult>
    address: (input: string) => Promise<ScanResult>
    dns: (input: string) => Promise<ScanResult>
    email: (input: string) => Promise<ScanResult>
    all: (inputs: ScanAllInputs) => Promise<AggregatedReport>
    cancel: (scanId: string) => void
    onProgress: (callback: (progress: ScanProgress) => void) => () => void
    onAllProgress: (callback: (progress: { module: string; status: string; progress: number; message: string }) => void) => () => void
  }
  db: {
    getFavorites: () => Promise<Array<{ id: string; label: string; scanType: string; input: string }>>
    addFavorite: (item: { label: string; scanType: string; input: string }) => Promise<void>
    removeFavorite: (id: string) => Promise<void>
    getHistory: () => Promise<ScanResult[]>
    getScanResult: (id: string) => Promise<ScanResult | null>
    clearHistory: () => Promise<void>
  }
  settings: {
    get: (key: string) => Promise<string | null>
    set: (key: string, value: string) => Promise<void>
    getApiKey: (provider: string) => Promise<string | null>
    setApiKey: (provider: string, key: string) => Promise<void>
    testApiKey: (provider: string, key: string) => Promise<{ ok: boolean; message: string }>
  }
  cache: {
    get: (key: string) => Promise<unknown | null>
    set: (key: string, value: unknown, ttl?: number) => Promise<void>
    clear: () => Promise<void>
  }
  app: {
    getVersion: () => Promise<string>
    openExternal: (url: string) => Promise<void>
  }
  export: {
    json: (data: ScanResult) => Promise<void>
    csv: (data: ScanResult) => Promise<void>
    pdf: (data: ScanResult) => Promise<void>
  }
}

const api: ElectronAPI = {
  scan: {
    ip: (input) => ipcRenderer.invoke(IpcChannels.SCAN_IP, input),
    username: (input) => ipcRenderer.invoke(IpcChannels.SCAN_USERNAME, input),
    address: (input) => ipcRenderer.invoke(IpcChannels.SCAN_ADDRESS, input),
    dns: (input) => ipcRenderer.invoke(IpcChannels.SCAN_DNS, input),
    email: (input) => ipcRenderer.invoke(IpcChannels.SCAN_EMAIL, input),
    all: (inputs) => ipcRenderer.invoke(IpcChannels.SCAN_ALL, inputs),
    cancel: (scanId) => ipcRenderer.send(IpcChannels.SCAN_CANCEL, scanId),
    onProgress: (callback) => {
      const handler = (_event: Electron.IpcRendererEvent, progress: ScanProgress): void => {
        callback(progress)
      }
      ipcRenderer.on(IpcChannels.SCAN_PROGRESS, handler)
      return () => {
        ipcRenderer.removeListener(IpcChannels.SCAN_PROGRESS, handler)
      }
    },
    onAllProgress: (callback) => {
      const handler = (_event: Electron.IpcRendererEvent, progress: { module: string; status: string; progress: number; message: string }): void => {
        callback(progress)
      }
      ipcRenderer.on(IpcChannels.SCAN_ALL_PROGRESS, handler)
      return () => {
        ipcRenderer.removeListener(IpcChannels.SCAN_ALL_PROGRESS, handler)
      }
    }
  },
  db: {
    getFavorites: () => ipcRenderer.invoke(IpcChannels.DB_GET_FAVORITES),
    addFavorite: (item) => ipcRenderer.invoke(IpcChannels.DB_ADD_FAVORITE, item),
    removeFavorite: (id) => ipcRenderer.invoke(IpcChannels.DB_REMOVE_FAVORITE, id),
    getHistory: () => ipcRenderer.invoke(IpcChannels.DB_GET_HISTORY),
    getScanResult: (id) => ipcRenderer.invoke(IpcChannels.DB_GET_SCAN_RESULT, id),
    clearHistory: () => ipcRenderer.invoke(IpcChannels.DB_CLEAR_HISTORY)
  },
  settings: {
    get: (key) => ipcRenderer.invoke(IpcChannels.SETTINGS_GET, key),
    set: (key, value) => ipcRenderer.invoke(IpcChannels.SETTINGS_SET, key, value),
    getApiKey: (provider) => ipcRenderer.invoke(IpcChannels.SETTINGS_GET_API_KEY, provider),
    setApiKey: (provider, key) => ipcRenderer.invoke(IpcChannels.SETTINGS_SET_API_KEY, provider, key),
    testApiKey: (provider, key) => ipcRenderer.invoke(IpcChannels.SETTINGS_TEST_API_KEY, provider, key)
  },
  cache: {
    get: (key) => ipcRenderer.invoke(IpcChannels.CACHE_GET, key),
    set: (key, value, ttl) => ipcRenderer.invoke(IpcChannels.CACHE_SET, key, value, ttl),
    clear: () => ipcRenderer.invoke(IpcChannels.CACHE_CLEAR)
  },
  app: {
    getVersion: () => ipcRenderer.invoke(IpcChannels.APP_GET_VERSION),
    openExternal: (url) => ipcRenderer.invoke(IpcChannels.APP_OPEN_EXTERNAL, url)
  },
  export: {
    json: (data) => ipcRenderer.invoke(IpcChannels.EXPORT_JSON, data),
    csv: (data) => ipcRenderer.invoke(IpcChannels.EXPORT_CSV, data),
    pdf: (data) => ipcRenderer.invoke(IpcChannels.EXPORT_PDF, data)
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('electronAPI', api)
} else {
  ;(window as unknown as Record<string, unknown>).electronAPI = api
}
