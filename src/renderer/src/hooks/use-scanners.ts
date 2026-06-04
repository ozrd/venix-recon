import { useMutation } from '@tanstack/react-query'
import { useState, useEffect, useCallback } from 'react'
import type { ScanAllInputs, AggregatedReport } from '@shared/types'

export function useIpLookup() {
  return useMutation({
    mutationFn: (input: string) => window.electronAPI.scan.ip(input)
  })
}

export function useUsernameLookup() {
  return useMutation({
    mutationFn: (input: string) => window.electronAPI.scan.username(input)
  })
}

export function useAddressLookup() {
  return useMutation({
    mutationFn: (input: string) => window.electronAPI.scan.address(input)
  })
}

export function useDnsLookup() {
  return useMutation({
    mutationFn: (input: string) => window.electronAPI.scan.dns(input)
  })
}

export function useEmailLookup() {
  return useMutation({
    mutationFn: (input: string) => window.electronAPI.scan.email(input)
  })
}

export type ScanMutation = ReturnType<typeof useIpLookup>

export function useScanner(type: string) {
  const ipLookup = useIpLookup()
  const usernameLookup = useUsernameLookup()
  const addressLookup = useAddressLookup()
  const dnsLookup = useDnsLookup()
  const emailLookup = useEmailLookup()

  const scanners: Record<string, typeof ipLookup> = {
    ip: ipLookup,
    username: usernameLookup,
    address: addressLookup,
    dns: dnsLookup,
    email: emailLookup
  }

  return scanners[type] ?? ipLookup
}

interface ModuleProgress {
  module: string
  status: string
  progress: number
  message: string
}

export function useAllScanners() {
  const [progressMap, setProgressMap] = useState<Record<string, ModuleProgress>>({})
  const [isRunning, setIsRunning] = useState(false)
  const [report, setReport] = useState<AggregatedReport | null>(null)

  useEffect(() => {
    const unsub = window.electronAPI.scan.onAllProgress((p) => {
      setProgressMap((prev) => ({ ...prev, [p.module]: p }))
    })
    return unsub
  }, [])

  const runAll = useCallback(async (inputs: ScanAllInputs): Promise<void> => {
    setIsRunning(true)
    setProgressMap({})
    setReport(null)
    try {
      const result = await window.electronAPI.scan.all(inputs)
      setReport(result)
    } catch (err) {
      console.error('Run all failed:', err)
    } finally {
      setIsRunning(false)
    }
  }, [])

  const reset = useCallback(() => {
    setProgressMap({})
    setReport(null)
  }, [])

  return { progressMap, isRunning, report, runAll, reset }
}
