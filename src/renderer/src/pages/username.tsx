import { useState } from 'react'
import { useUsernameLookup } from '../hooks/use-scanners'
import { useAddFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Skeleton } from '../components/ui/skeleton'
import type { UsernameProfile } from '@shared/types'

export function UsernamePage(): JSX.Element {
  const [input, setInput] = useState('')
  const [favSaved, setFavSaved] = useState(false)
  const { mutate, data, isPending, error } = useUsernameLookup()
  const addFav = useAddFavorite()

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    if (input.trim()) {
      setFavSaved(false)
      mutate(input.trim())
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Username Search</h1>
        <p className="text-muted-foreground">Search for a username across 10+ social platforms</p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          placeholder="Enter username"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Searching...' : 'Search'}
        </Button>
      </form>

      {isPending && (
        <div className="space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-40 w-full" />
        </div>
      )}

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">Error: {(error as Error).message}</p>
          </CardContent>
        </Card>
      )}

      {data && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">Results for @{input}</h2>
            <Badge variant="secondary">Confidence: {data.confidence}%</Badge>
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.electronAPI.export.json(data)}
              >
                Export
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={addFav.isPending || favSaved}
                onClick={() => {
                  addFav.mutate(
                    { label: `Username: ${input}`, scanType: 'username', input },
                    { onSuccess: () => setFavSaved(true) }
                  )
                }}
              >
                {favSaved ? '★ Saved' : '☆ Save'}
              </Button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {data.sources.map((source) => {
              const profile = source.data as unknown as UsernameProfile
              return (
                <Card key={source.sourceName} className={profile.found ? 'border-green-500/30' : 'opacity-60'}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-base">
                      <span>{source.sourceName}</span>
                      <Badge variant={profile.found ? 'default' : 'secondary'}>
                        {profile.found ? 'Found' : 'Not found'}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  {profile.found && (
                    <CardContent>
                      {profile.displayName && (
                        <p className="text-sm text-muted-foreground">{profile.displayName}</p>
                      )}
                      {profile.bio && (
                        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{profile.bio}</p>
                      )}
                    </CardContent>
                  )}
                </Card>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
