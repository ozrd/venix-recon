import { useFavorites, useRemoveFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'

export function FavoritesPage(): JSX.Element {
  const { data, isLoading } = useFavorites()
  const removeFav = useRemoveFavorite()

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

      <div className="grid gap-3 md:grid-cols-2">
        {data?.map((fav) => (
          <Card key={fav.id}>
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
        ))}
      </div>
    </div>
  )
}
