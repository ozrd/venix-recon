import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../lib/query-keys'

export function useFavorites() {
  return useQuery({
    queryKey: queryKeys.favorites.all,
    queryFn: () => window.electronAPI.db.getFavorites()
  })
}

export function useAddFavorite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (item: { label: string; scanType: string; input: string }) =>
      window.electronAPI.db.addFavorite(item),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all })
    }
  })
}

export function useRemoveFavorite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => window.electronAPI.db.removeFavorite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all })
    }
  })
}

export function useHistory() {
  return useQuery({
    queryKey: queryKeys.history.all,
    queryFn: () => window.electronAPI.db.getHistory()
  })
}

export function useClearHistory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => window.electronAPI.db.clearHistory(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.history.all })
    }
  })
}

export function useScanResult(id: string) {
  return useQuery({
    queryKey: queryKeys.scan.result(id),
    queryFn: () => window.electronAPI.db.getScanResult(id),
    enabled: !!id
  })
}

export function useApiKey(provider: string) {
  return useQuery({
    queryKey: queryKeys.settings.apiKey(provider),
    queryFn: () => window.electronAPI.settings.getApiKey(provider)
  })
}

export function useSetApiKey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ provider, key }: { provider: string; key: string }) =>
      window.electronAPI.settings.setApiKey(provider, key),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.all })
    }
  })
}
