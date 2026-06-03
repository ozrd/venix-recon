import { z } from 'zod'
import { createLogger } from '../logger'

const logger = createLogger('safe-http-client')

interface SafeHttpClientOptions {
  timeout?: number
  maxRetries?: number
  baseUrl?: string
  headers?: Record<string, string>
}

interface RateLimiterOptions {
  tokensPerInterval: number
  intervalMs: number
}

class TokenBucket {
  private tokens: number
  private lastRefill: number
  private readonly maxTokens: number
  private readonly intervalMs: number

  constructor(options: RateLimiterOptions) {
    this.tokens = options.tokensPerInterval
    this.maxTokens = options.tokensPerInterval
    this.lastRefill = Date.now()
    this.intervalMs = options.intervalMs
  }

  private refill(): void {
    const now = Date.now()
    const elapsed = now - this.lastRefill
    const tokensToAdd = Math.floor(elapsed / this.intervalMs) * this.maxTokens
    if (tokensToAdd > 0) {
      this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd)
      this.lastRefill = now
    }
  }

  public tryConsume(): boolean {
    this.refill()
    if (this.tokens >= 1) {
      this.tokens--
      return true
    }
    return false
  }

  public async waitForToken(): Promise<void> {
    while (!this.tryConsume()) {
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }
}

export class SafeHttpClient {
  private readonly defaultTimeout: number
  private readonly maxRetries: number
  private readonly defaultHeaders: Record<string, string>
  private readonly bucket: TokenBucket

  constructor(options: SafeHttpClientOptions & RateLimiterOptions = {
    timeout: 10000,
    maxRetries: 2,
    tokensPerInterval: 10,
    intervalMs: 1000,
    headers: {}
  }) {
    this.defaultTimeout = options.timeout ?? 10000
    this.maxRetries = options.maxRetries ?? 2
    this.defaultHeaders = {
      'User-Agent': 'Venix-Recon/1.0 (OSINT Desktop Application)',
      Accept: 'application/json',
      ...options.headers
    }
    this.bucket = new TokenBucket({
      tokensPerInterval: options.tokensPerInterval ?? 10,
      intervalMs: options.intervalMs ?? 1000
    })
  }

  private isPrivateIp(hostname: string): boolean {
    const parts = hostname.split('.').map(Number)
    if (parts.length !== 4) return false
    if (parts.some((p) => isNaN(p) || p < 0 || p > 255)) return false

    const [o1, o2] = parts
    if (o1 === 10) return true
    if (o1 === 172 && o2 !== undefined && o2 >= 16 && o2 <= 31) return true
    if (o1 === 192 && o2 === 168) return true
    if (o1 === 127) return true
    if (o1 === 0) return true
    if (o1 === 169 && o2 === 254) return true
    if (o1 === 100 && o2 !== undefined && o2 >= 64 && o2 <= 127) return true

    return false
  }

  public async get<T>(
    url: string,
    schema: z.ZodType<T>,
    options?: { timeout?: number; headers?: Record<string, string> }
  ): Promise<{ data: T; latencyMs: number }> {
    await this.bucket.waitForToken()

    let lastError: Error | null = null
    const timeout = options?.timeout ?? this.defaultTimeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    try {
      const urlObj = new URL(url)
      if (this.isPrivateIp(urlObj.hostname)) {
        throw new Error(`SSRF blocked: private IP/hostname ${urlObj.hostname}`)
      }
    } catch (e) {
      if (e instanceof TypeError) {
        throw new Error(`Invalid URL: ${url}`)
      }
      throw e
    }

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const startTime = Date.now()
        const response = await fetch(url, {
          method: 'GET',
          headers: { ...this.defaultHeaders, ...options?.headers },
          signal: controller.signal
        })
        clearTimeout(timeoutId)
        const latencyMs = Date.now() - startTime

        if (!response.ok) {
          if (response.status === 429) {
            logger.warn({ url, status: response.status }, 'Rate limited, retrying...')
            await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)))
            continue
          }
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const raw = await response.json()
        const data = schema.parse(raw)

        return { data, latencyMs }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error))
        if (attempt < this.maxRetries) {
          const delay = 500 * Math.pow(2, attempt)
          await new Promise((resolve) => setTimeout(resolve, delay))
        }
      }
    }

    clearTimeout(timeoutId)
    throw lastError ?? new Error('Request failed')
  }
}
