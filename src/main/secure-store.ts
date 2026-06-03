import ElectronStore from 'electron-store'

interface SecureStoreSchema {
  apiKeys: Record<string, string>
}

let store: ElectronStore<SecureStoreSchema> | null = null

export function getSecureStore(): ElectronStore<SecureStoreSchema> {
  if (!store) {
    store = new ElectronStore<SecureStoreSchema>({
      name: 'secure-config',
      encryptionKey: 'venix-recon-secure-v1',
      defaults: {
        apiKeys: {}
      }
    })
  }
  return store
}

export function getApiKey(provider: string): string | null {
  const s = getSecureStore()
  const keys = s.get('apiKeys')
  return (keys as Record<string, string>)[provider] ?? null
}

export function setApiKey(provider: string, key: string): void {
  const s = getSecureStore()
  const keys = { ...(s.get('apiKeys') as Record<string, string>) }
  keys[provider] = key
  s.set('apiKeys', keys)
}
