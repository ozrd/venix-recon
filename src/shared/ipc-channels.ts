export const IpcChannels = {
  // Scan operations
  SCAN_IP: 'scan:ip',
  SCAN_USERNAME: 'scan:username',
  SCAN_ADDRESS: 'scan:address',
  SCAN_DNS: 'scan:dns',
  SCAN_EMAIL: 'scan:email',
  SCAN_ALL: 'scan:all',
  SCAN_ALL_PROGRESS: 'scan:all-progress',
  SCAN_PROGRESS: 'scan:progress',
  SCAN_CANCEL: 'scan:cancel',

  // Database operations
  DB_GET_FAVORITES: 'db:get-favorites',
  DB_ADD_FAVORITE: 'db:add-favorite',
  DB_REMOVE_FAVORITE: 'db:remove-favorite',
  DB_GET_HISTORY: 'db:get-history',
  DB_GET_SCAN_RESULT: 'db:get-scan-result',
  DB_CLEAR_HISTORY: 'db:clear-history',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  SETTINGS_GET_API_KEY: 'settings:get-api-key',
  SETTINGS_SET_API_KEY: 'settings:set-api-key',
  SETTINGS_TEST_API_KEY: 'settings:test-api-key',

  // Cache
  CACHE_GET: 'cache:get',
  CACHE_SET: 'cache:set',
  CACHE_CLEAR: 'cache:clear',

  // Window
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',

  // App
  APP_GET_VERSION: 'app:get-version',
  APP_OPEN_EXTERNAL: 'app:open-external',

  // Export
  EXPORT_JSON: 'export:json',
  EXPORT_CSV: 'export:csv',
  EXPORT_PDF: 'export:pdf'
} as const

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels]

export const ScanTypes = {
  IP: 'ip',
  USERNAME: 'username',
  ADDRESS: 'address',
  DNS: 'dns',
  EMAIL: 'email'
} as const

export type ScanType = (typeof ScanTypes)[keyof typeof ScanTypes]
