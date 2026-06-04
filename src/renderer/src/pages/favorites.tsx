import { useRef, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useFavorites, useRemoveFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'

export function FavoritesPage(): JSX.Element {
  const { data, isLoading } = useFavorites()
  const removeFav = useRemoveFavorite()
  const scrollRef = useRef<HTMLDivElement>(null)

  const virtualizer = useVirtualizer({
    count: data?.length ?? 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: useCallback(() => 100, []),
    overscan: 5
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Favorites</h1>
        <p className="text-muted-foreground">Your saved targets for quick scanning</p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {data && data.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">No favorites yet</p>
          </CardContent>
        </Card>
      )}

      {data && data.length > 0 && (
        <div ref={scrollRef} className="max-h-[70vh] overflow-auto">
          <div
            style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}
            className="grid gap-3 md:grid-cols-2"
          >
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const fav = data[virtualItem.index]
              if (!fav) return null
              return (
                <div
                  key={fav.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualItem.size}px`,
                    transform: `translateY(${virtualItem.start}px)`
                  }}
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between text-base">
                        <span>{fav.label}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{fav.scanType}</Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            disabled={removeFav.isPending}
                            onClick={() => removeFav.mutate(fav.id)}
                          >
                            ✕
                          </Button>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{fav.input}</p>
                    </CardContent>
                  </Card>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
