import { z } from 'zod'
import { BaseScanner, type ScannerMetadata } from './base-scanner'
import { SafeHttpClient } from './safe-http-client'
import { getCache, setCache } from '../db/cache'
import type { ScanResult, SourceResult, IpInfo } from '@shared/types'
import { getApiKey } from '../secure-store'

const ipApiSchema = z.object({
  status: z.string(),
  country: z.string().optional(),
  regionName: z.string().optional(),
  city: z.string().optional(),
  zip: z.string().optional(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  isp: z.string().optional(),
  org: z.string().optional(),
  as: z.string().optional(),
  timezone: z.string().optional(),
  query: z.string()
})

const ipInfoSchema = z.object({
  ip: z.string(),
  hostname: z.string().optional(),
  city: z.string().optional(),
  region: z.string().optional(),
  country: z.string().optional(),
  loc: z.string().optional(),
  org: z.string().optional(),
  postal: z.string().optional(),
  timezone: z.string().optional()
})

const httpClient = new SafeHttpClient({
  timeout: 8000,
  tokensPerInterval: 5,
  intervalMs: 1000
})

export class IpLookupScanner extends BaseScanner {
  public metadata: ScannerMetadata = {
    name: 'IP Lookup',
    description: 'Lookup IP address geolocation, ISP, and threat data',
    scanType: 'ip',
    sources: ['ip-api.com', 'ipinfo.io'],
    requiresApiKey: false
  }

  public async execute(input: string): Promise<ScanResult> {
    const base = this.createBaseResult(input)
    const sources: SourceResult[] = []

    const cached = getCache(`ip:${input}`)
    if (cached) {
      const cachedResult = cached as ScanResult
      return {
        ...base,
        sources: cachedResult.sources.slice(0, 1),
        confidence: 100,
        crossVerified: false
      }
    }

    const primaryResult = await this.queryPrimary(input)
    sources.push(primaryResult.source)

    try {
      const secondaryResult = await this.querySecondary(input)
      if (secondaryResult) {
        sources.push(secondaryResult)
      }
    } catch {
      // secondary source failed, proceed with primary only
    }

    const confidence = this.calculateConfidence(primaryResult.data)
    const scanResult: ScanResult = {
      ...base,
      sources,
      crossVerified: sources.length > 1,
      confidence
    }

    setCache(`ip:${input}`, scanResult, 3600)
    return scanResult
  }

  private async queryPrimary(ip: string): Promise<{ source: SourceResult; data: IpInfo }> {
    const startTime = Date.now()
    try {
      const { data, latencyMs } = await httpClient.get(
        `http://ip-api.com/json/${ip}?fields=status,country,regionName,city,zip,lat,lon,isp,org,as,timezone,query`,
        ipApiSchema
      )

      const info: IpInfo = {
        ip: data.query,
        country: data.country,
        region: data.regionName,
        city: data.city,
        zip: data.zip,
        lat: data.lat,
        lon: data.lon,
        isp: data.isp,
        org: data.org,
        asn: data.as,
        timezone: data.timezone,
        confidence: data.status === 'success' ? 90 : 0,
        sources: ['ip-api.com']
      }

      return {
        source: {
          sourceName: 'ip-api.com',
          status: data.status === 'success' ? 'success' : 'error',
          data: info as unknown as Record<string, unknown>,
          latencyMs
        },
        data: info
      }
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Unknown error'
      return {
        source: {
          sourceName: 'ip-api.com',
          status: 'error',
          data: {},
          error,
          latencyMs: Date.now() - startTime
        },
        data: { ip, confidence: 0, sources: ['ip-api.com'] }
      }
    }
  }

  private async querySecondary(ip: string): Promise<SourceResult | null> {
    const apiKey = getApiKey('ipinfo.io')
    if (!apiKey) {
      return null
    }

    const startTime = Date.now()
    try {
      const { data, latencyMs } = await httpClient.get(
        `https://ipinfo.io/${ip}?token=${apiKey}`,
        ipInfoSchema
      )

      const loc = data.loc?.split(',').map(Number) ?? []

      const info: IpInfo = {
        ip: data.ip,
        hostname: data.hostname,
        city: data.city,
        region: data.region,
        country: data.country,
        zip: data.postal,
        lat: loc[0],
        lon: loc[1],
        org: data.org,
        timezone: data.timezone,
        confidence: 85,
        sources: ['ipinfo.io']
      }

      return {
        sourceName: 'ipinfo.io',
        status: 'success',
        data: info as unknown as Record<string, unknown>,
        latencyMs
      }
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Unknown error'
      return {
        sourceName: 'ipinfo.io',
        status: 'error',
        data: {},
        error,
        latencyMs: Date.now() - startTime
      }
    }
  }

  private calculateConfidence(primaryData: IpInfo): number {
    return primaryData.confidence > 0 ? primaryData.confidence : 0
  }
}

export const ipLookup = new IpLookupScanner().execute.bind(new IpLookupScanner())
