import { z } from 'zod'
import { BaseScanner, type ScannerMetadata } from './base-scanner'
import { SafeHttpClient } from './safe-http-client'
import { getCache, setCache } from '../db/cache'
import type { ScanResult, SourceResult, AddressInfo } from '@shared/types'

const nominatimSchema = z.array(
  z.object({
    display_name: z.string(),
    lat: z.string(),
    lon: z.string(),
    type: z.string().optional(),
    importance: z.number().optional(),
    address: z
      .object({
        road: z.string().optional(),
        city: z.string().optional(),
        town: z.string().optional(),
        village: z.string().optional(),
        state: z.string().optional(),
        country: z.string().optional(),
        postcode: z.string().optional()
      })
      .optional(),
    boundingbox: z.array(z.string()).optional()
  })
)

const httpClient = new SafeHttpClient({
  timeout: 8000,
  tokensPerInterval: 1,
  intervalMs: 1000
})

export class AddressLookupScanner extends BaseScanner {
  public metadata: ScannerMetadata = {
    name: 'Address Lookup',
    description: 'Geocode addresses and reverse geocode coordinates',
    scanType: 'address',
    sources: ['Nominatim'],
    requiresApiKey: false
  }

  public async execute(input: string): Promise<ScanResult> {
    const base = this.createBaseResult(input)
    const sources: SourceResult[] = []
    const isCoordinates = /^-?\d+\.?\d*,\s*-?\d+\.?\d*$/.test(input.trim())

    const cached = getCache(`address:${input}`)
    if (cached) {
      return cached as ScanResult
    }

    try {
      const query = isCoordinates ? input.trim().replace(/\s/g, '') : input
      const endpoint = isCoordinates
        ? `https://nominatim.openstreetmap.org/reverse?format=json&lat=${query.split(',')[0]}&lon=${query.split(',')[1]}&addressdetails=1`
        : `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(input)}&addressdetails=1&limit=5`

      const { data, latencyMs } = await httpClient.get(endpoint, nominatimSchema, {
        headers: { 'User-Agent': 'Venix-Recon/1.0 (OSINT Desktop Application)' }
      })

      if (data.length === 0) {
        throw new Error('No results found')
      }

      const first = data[0]!
      const addr = first.address

      const info: AddressInfo = {
        displayName: first.display_name,
        lat: parseFloat(first.lat),
        lon: parseFloat(first.lon),
        street: addr?.road,
        city: addr?.city ?? addr?.town ?? addr?.village,
        region: addr?.state,
        country: addr?.country,
        postalCode: addr?.postcode,
        confidence: Math.round((first.importance ?? 0.5) * 100),
        boundingBox: first.boundingbox
          ? [
              parseFloat(first.boundingbox[0]!),
              parseFloat(first.boundingbox[1]!),
              parseFloat(first.boundingbox[2]!),
              parseFloat(first.boundingbox[3]!)
            ]
          : undefined
      }

      sources.push({
        sourceName: 'Nominatim',
        status: 'success',
        data: info as unknown as Record<string, unknown>,
        latencyMs
      })

      const scanResult: ScanResult = {
        ...base,
        sources,
        confidence: info.confidence,
        crossVerified: false
      }

      setCache(`address:${input}`, scanResult, 86400)
      return scanResult
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Unknown error'
      sources.push({
        sourceName: 'Nominatim',
        status: 'error',
        data: {},
        error,
        latencyMs: 0
      })

      return {
        ...base,
        sources,
        status: 'failed',
        error,
        confidence: 0,
        crossVerified: false
      }
    }
  }
}

export const addressLookup = new AddressLookupScanner().execute.bind(new AddressLookupScanner())
