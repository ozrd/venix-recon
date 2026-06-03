import { useMutation } from '@tanstack/react-query'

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
