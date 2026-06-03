import { describe, it, expect } from 'vitest'
import { IpcChannels, ScanTypes } from '../ipc-channels'

describe('IpcChannels', () => {
  it('has unique channel values', () => {
    const values = Object.values(IpcChannels)
    const unique = new Set(values)
    expect(unique.size).toBe(values.length)
  })

  it('includes all required scan channels', () => {
    expect(IpcChannels.SCAN_IP).toBe('scan:ip')
    expect(IpcChannels.SCAN_USERNAME).toBe('scan:username')
    expect(IpcChannels.SCAN_ADDRESS).toBe('scan:address')
    expect(IpcChannels.SCAN_DNS).toBe('scan:dns')
    expect(IpcChannels.SCAN_EMAIL).toBe('scan:email')
  })
})

describe('ScanTypes', () => {
  it('matches IpcChannels scan types', () => {
    const scanTypes = Object.values(ScanTypes)
    expect(scanTypes).toContain('ip')
    expect(scanTypes).toContain('username')
    expect(scanTypes).toContain('address')
    expect(scanTypes).toContain('dns')
    expect(scanTypes).toContain('email')
  })
})