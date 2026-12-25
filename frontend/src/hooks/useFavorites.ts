import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addFavorite, getFavorites, removeFavorite } from '../api/favorites'
import { useAuth } from './useAuth'

// One query for the favorites page and every heart. The user id is in the key, so one user's list never shows to the next.
// shortcut: a list that grew past 100 (hidden products came back) shows its first 100; page through it if that gets common.
export function useFavorites() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: ({ signal }) => getFavorites(signal),
    enabled: !!user,
  })
}

export function useFavorite(productId: number) {
  const queryClient = useQueryClient()
  const favorites = useFavorites()
  const saved = favorites.data?.items.some((p) => p.id === productId) ?? false
  const change = useMutation({
    mutationFn: (save: boolean) => (save ? addFavorite(productId) : removeFavorite(productId)),
    // Returned, so the change stays pending until the list is up to date and the heart does not flicker.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
  })
  const shown = change.isPending ? change.variables : saved
  return {
    saved: shown,
    error: change.error,
    toggle: () => {
      if (!change.isPending) change.mutate(!saved)
    },
  }
}
