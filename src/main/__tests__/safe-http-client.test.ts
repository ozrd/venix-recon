import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SafeHttpClient } from '../scanners/safe-http-client'
import { z } from 'zod'

const testSchema = z.object({ message: z.string() })

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('SafeHttpClient', () => {
  it('blocks private IPs (SSRF guard)', async () => {
    const client = new SafeHttpClient({ timeout: 1000, maxRetries: 0, tokensPerInterval: 100, intervalMs: 10 })
    await expect(
      client.get('http://10.0.0.1/test', testSchema)
    ).rejects.toThrow(/SSRF blocked/)
  })

  it('blocks localhost', async () => {
    const client = new SafeHttpClient({ timeout: 1000, maxRetries: 0, tokensPerInterval: 100, intervalMs: 10 })
    await expect(
      client.get('http://127.0.0.1/test', testSchema)
    ).rejects.toThrow(/SSRF blocked/)
  })

  it('throws on invalid URL', async () => {
    const client = new SafeHttpClient({ timeout: 1000, maxRetries: 0, tokensPerInterval: 100, intervalMs: 10 })
    await expect(
      client.get('not-a-url', testSchema)
    ).rejects.toThrow(/Invalid URL/)
  })

  it('allows public IPs', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network error'))
    const client = new SafeHttpClient({ timeout: 1000, maxRetries: 0, tokensPerInterval: 100, intervalMs: 10 })
    await expect(
      client.get('http://8.8.8.8/test', testSchema)
    ).rejects.toThrow('network error')
  })
})