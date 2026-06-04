import { useState } from 'react'
import { useUsernameLookup } from '../hooks/use-scanners'
import { useAddFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Skeleton } from '../components/ui/skeleton'
import { ExportDropdown } from '../components/export-dropdown'
import type { UsernameProfile } from '@shared/types'

const EXAMPLES = ['torvalds', 'johndoe', 'github']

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

      {!input && !isPending && !error && !data && (
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground">Try an example:</span>
          {EXAMPLES.map((ex) => (
            <Button key={ex} variant="ghost" size="sm" onClick={() => { setInput(ex); mutate(ex) }}>
              @{ex}
            </Button>
          ))}
        </div>
      )}

      {isPending && (
        <div aria-live="polite" role="status" className="space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-40 w-full" />
        </div>
      )}

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6 space-y-2">
            <p className="text-destructive">Error: {(error as Error).message}</p>
            <Button variant="outline" size="sm" onClick={() => mutate(input.trim())}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {data && (
        <div aria-live="polite" role="region" className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">Results for @{input}</h2>
            <Badge variant="secondary">Confidence: {data.confidence}%</Badge>
            <div className="ml-auto flex items-center gap-2">
              <ExportDropdown data={data} />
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
