import type { ScanResult } from '@shared/types'
import type { ScanType } from '@shared/ipc-channels'

export interface ScannerMetadata {
  name: string
  description: string
  scanType: ScanType
  sources: string[]
  requiresApiKey: boolean
}

export abstract class BaseScanner {
  public abstract metadata: ScannerMetadata

  public abstract execute(input: string): Promise<ScanResult>

  protected generateId(): string {
    return `${this.metadata.scanType}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  }

  protected createBaseResult(input: string): Omit<ScanResult, 'sources'> {
    return {
      id: this.generateId(),
      scanType: this.metadata.scanType,
      input,
      timestamp: new Date().toISOString(),
      status: 'completed',
      crossVerified: false,
      confidence: 0
    }
  }
}
