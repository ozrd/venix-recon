export const queryKeys = {
  scan: {
    all: ['scan'] as const,
    byType: (type: string) => ['scan', type] as const,
    result: (id: string) => ['scan', 'result', id] as const
  },
  favorites: {
    all: ['favorites'] as const
  },
  history: {
    all: ['history'] as const
  },
  settings: {
    all: ['settings'] as const,
    byKey: (key: string) => ['settings', key] as const,
    apiKey: (provider: string) => ['settings', 'api-key', provider] as const
  }
}
