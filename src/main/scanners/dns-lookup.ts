import { promises as dns } from 'dns'
import { BaseScanner, type ScannerMetadata } from './base-scanner'
import { getCache, setCache } from '../db/cache'
import type { ScanResult, SourceResult, DnsInfo } from '@shared/types'

export class DnsLookupScanner extends BaseScanner {
  public metadata: ScannerMetadata = {
    name: 'DNS Lookup',
    description: 'Perform DNS record lookups (A, AAAA, MX, TXT, NS, CNAME)',
    scanType: 'dns',
    sources: ['system-dns'],
    requiresApiKey: false
  }

  public async execute(input: string): Promise<ScanResult> {
    const base = this.createBaseResult(input)

    const cached = getCache(`dns:${input}`)
    if (cached) {
      return cached as ScanResult
    }

    const records: Record<string, string[]> = {}
    const errors: string[] = []
    const startTime = Date.now()

    const dnsTypes: Array<{ key: string; method: () => Promise<string[]> }> = [
      { key: 'a', method: () => dns.resolve4(input).catch(() => []) },
      { key: 'aaaa', method: () => dns.resolve6(input).catch(() => []) },
      { key: 'mx', method: () => dns.resolveMx(input).then((r) => r.map((e) => `${e.priority} ${e.exchange}`)).catch(() => []) },
      { key: 'txt', method: () => dns.resolveTxt(input).then((r) => r.map((e) => e.join(' '))).catch(() => []) },
      { key: 'ns', method: () => dns.resolveNs(input).catch(() => []) },
      { key: 'cname', method: () => dns.resolveCname(input).catch(() => []) }
    ]

    const soaResult = await dns.resolveSoa(input).catch(() => null)

    for (const { key, method } of dnsTypes) {
      try {
        const values = await method()
        if (values.length > 0) {
          records[key] = values
        }
      } catch (e) {
        errors.push(`${key}: ${e instanceof Error ? e.message : 'failed'}`)
      }
    }

    const latencyMs = Date.now() - startTime

    const dnsInfo: DnsInfo = {
      a: records['a'],
      aaaa: records['aaaa'],
      mx: records['mx'],
      txt: records['txt'],
      ns: records['ns'],
      cname: records['cname'],
      soa: soaResult
        ? {
            nsname: soaResult.nsname,
            hostmaster: soaResult.hostmaster,
            serial: String(soaResult.serial),
            refresh: String(soaResult.refresh),
            retry: String(soaResult.retry),
            expire: String(soaResult.expire),
            minttl: String(soaResult.minttl)
          }
        : undefined
    }

    const sourceResult: SourceResult = {
      sourceName: 'system-dns',
      status: Object.keys(records).length > 0 ? 'success' : 'error',
      data: dnsInfo as unknown as Record<string, unknown>,
      latencyMs,
      error: errors.length > 0 ? errors.join('; ') : undefined
    }

    const confidence = Object.keys(records).length > 0 ? 95 : 0
    const scanResult: ScanResult = {
      ...base,
      sources: [sourceResult],
      confidence,
      crossVerified: false
    }

    setCache(`dns:${input}`, scanResult, 300)
    return scanResult
  }
}

export const dnsLookup = new DnsLookupScanner().execute.bind(new DnsLookupScanner())
