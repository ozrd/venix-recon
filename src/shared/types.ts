import type { ScanType } from './ipc-channels'

export interface ScanResult {
  id: string
  scanType: ScanType
  input: string
  timestamp: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  sources: SourceResult[]
  crossVerified: boolean
  confidence: number
  error?: string
}

export interface SourceResult {
  sourceName: string
  status: 'success' | 'error' | 'rate-limited'
  data: Record<string, unknown>
  error?: string
  latencyMs: number
}

export interface ScanProgress {
  scanId: string
  sourceName: string
  progress: number
  status: string
}

export interface IpInfo {
  ip: string
  country?: string
  region?: string
  city?: string
  zip?: string
  lat?: number
  lon?: number
  isp?: string
  org?: string
  asn?: string
  timezone?: string
  hostname?: string
  isVpn?: boolean
  isProxy?: boolean
  isTor?: boolean
  confidence: number
  sources: string[]
}

export interface UsernameProfile {
  platform: string
  url: string
  found: boolean
  displayName?: string
  avatarUrl?: string
  bio?: string
  followers?: number
  following?: number
  posts?: number
  accountCreated?: string
  lastActive?: string
}

export interface AddressInfo {
  displayName: string
  lat: number
  lon: number
  street?: string
  city?: string
  region?: string
  country?: string
  postalCode?: string
  confidence: number
  boundingBox?: [number, number, number, number]
}

export interface DnsInfo {
  a?: string[]
  aaaa?: string[]
  mx?: string[]
  txt?: string[]
  ns?: string[]
  cname?: string[]
  soa?: Record<string, string>
}

export interface ScanConfig {
  timeout?: number
  maxRetries?: number
  useCache?: boolean
}

export interface AggregatedReport {
  id: string
  timestamp: string
  modules: Record<string, ModuleResult>
}

export interface ModuleResult {
  scanType: ScanType
  input: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped'
  progress: number
  result?: ScanResult
  error?: string
}

export interface ScanAllInputs {
  ip?: string
  username?: string
  address?: string
  dns?: string
  email?: string
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system'
  apiKeys: Record<string, string>
  cacheTtl: number
  maxConcurrentScans: number
  exportFormat: 'json' | 'pdf'
}
