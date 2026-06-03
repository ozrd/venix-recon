import { useState } from 'react'
import { useEmailLookup } from '../hooks/use-scanners'
import { useAddFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Skeleton } from '../components/ui/skeleton'

export function EmailPage(): JSX.Element {
  const [input, setInput] = useState('')
  const [favSaved, setFavSaved] = useState(false)
  const { mutate, data, isPending, error } = useEmailLookup()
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
        <h1 className="text-2xl font-bold">Email Lookup</h1>
        <p className="text-muted-foreground">Check email against breach databases</p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          placeholder="Enter email address"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Checking...' : 'Check'}
        </Button>
      </form>

      {isPending && (
        <div className="space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-20 w-full" />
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
            <h2 className="text-xl font-semibold">Results for {input}</h2>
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
                    { label: `Email: ${input}`, scanType: 'email', input },
                    { onSuccess: () => setFavSaved(true) }
                  )
                }}
              >
                {favSaved ? '★ Saved' : '☆ Save'}
              </Button>
            </div>
          </div>

          {data.sources.map((source) => {
            if (source.sourceName === 'haveibeenpwned') {
              const breached = source.data.breached as boolean
              return (
                <Card key={source.sourceName}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>Have I Been Pwned</span>
                      <Badge variant={breached ? 'destructive' : 'default'}>
                        {breached ? 'Breached' : 'Not found'}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {breached
                        ? 'This email was found in known data breaches!'
                        : 'No known breaches found for this email.'}
                    </p>
                  </CardContent>
                </Card>
              )
            }
            return (
              <Card key={source.sourceName}>
                <CardHeader>
                  <CardTitle>{source.sourceName}</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="overflow-auto rounded bg-muted p-2 text-xs">
                    {JSON.stringify(source.data, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
