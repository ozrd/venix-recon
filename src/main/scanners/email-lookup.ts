import { BaseScanner, type ScannerMetadata } from './base-scanner'
import { getCache, setCache } from '../db/cache'
import { getApiKey } from '../secure-store'
import type { ScanResult, SourceResult } from '@shared/types'

export class EmailLookupScanner extends BaseScanner {
  public metadata: ScannerMetadata = {
    name: 'Email Lookup',
    description: 'Check email against breach databases and validate format',
    scanType: 'email',
    sources: ['haveibeenpwned', 'hunter.io'],
    requiresApiKey: true
  }

  public async execute(input: string): Promise<ScanResult> {
    const base = this.createBaseResult(input)
    const sources: SourceResult[] = []

    if (!this.isValidEmail(input)) {
      return {
        ...base,
        sources: [
          {
            sourceName: 'validation',
            status: 'error',
            data: {},
            error: 'Invalid email format',
            latencyMs: 0
          }
        ],
        status: 'failed',
        error: 'Invalid email format',
        confidence: 0,
        crossVerified: false
      }
    }

    const cached = getCache(`email:${input}`)
    if (cached) {
      return cached as ScanResult
    }

    const breachResult = await this.checkBreaches(input)
    if (breachResult) {
      sources.push(breachResult)
    }

    const hunterResult = await this.checkHunter(input)
    if (hunterResult) {
      sources.push(hunterResult)
    }

    const confidence = sources.some((s) => s.status === 'success') ? 60 : 0
    const scanResult: ScanResult = {
      ...base,
      sources,
      crossVerified: sources.filter((s) => s.status === 'success').length > 1,
      confidence
    }

    setCache(`email:${input}`, scanResult, 1800)
    return scanResult
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  private async checkBreaches(email: string): Promise<SourceResult | null> {
    const startTime = Date.now()
    try {
      const sha1 = await this.sha1Hex(email.toLowerCase())
      const prefix = sha1.substring(0, 5)
      const suffix = sha1.substring(5)

      const response = await fetch(
        `https://api.pwnedpasswords.com/range/${prefix}`,
        { headers: { 'User-Agent': 'Venix-Recon/1.0' } }
      )

      const text = await response.text()
      const latencyMs = Date.now() - startTime
      const found = text
        .split('\n')
        .some((line) => line.trim().toLowerCase().startsWith(suffix.toLowerCase()))

      return {
        sourceName: 'haveibeenpwned',
        status: 'success',
        data: {
          breached: found,
          hashPrefix: prefix,
          checked: true
        },
        latencyMs
      }
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Unknown error'
      return {
        sourceName: 'haveibeenpwned',
        status: 'error',
        data: {},
        error,
        latencyMs: Date.now() - startTime
      }
    }
  }

  private async checkHunter(email: string): Promise<SourceResult | null> {
    const apiKey = getApiKey('hunter.io')
    if (!apiKey) return null

    const startTime = Date.now()
    try {
      const response = await fetch(
        `https://api.hunter.io/v2/email-verifier?email=${encodeURIComponent(email)}&api_key=${apiKey}`
      )
      const data = await response.json()
      const latencyMs = Date.now() - startTime

      return {
        sourceName: 'hunter.io',
        status: 'success',
        data: data?.data ?? data,
        latencyMs
      }
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Unknown error'
      return {
        sourceName: 'hunter.io',
        status: 'error',
        data: {},
        error,
        latencyMs: Date.now() - startTime
      }
    }
  }

  private async sha1Hex(input: string): Promise<string> {
    const encoder = new TextEncoder()
    const data = encoder.encode(input)
    const hashBuffer = await crypto.subtle.digest('SHA-1', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
  }
}

export const emailLookup = new EmailLookupScanner().execute.bind(new EmailLookupScanner())
