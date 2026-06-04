import { useState } from 'react'
import { useEmailLookup } from '../hooks/use-scanners'
import { useAddFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Skeleton } from '../components/ui/skeleton'
import { ExportDropdown } from '../components/export-dropdown'

const EXAMPLES = ['test@example.com', 'admin@google.com']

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

      {!input && !isPending && !error && !data && (
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground">Try an example:</span>
          {EXAMPLES.map((ex) => (
            <Button key={ex} variant="ghost" size="sm" onClick={() => { setInput(ex); mutate(ex) }}>
              {ex}
            </Button>
          ))}
        </div>
      )}

      {isPending && (
        <div aria-live="polite" role="status" className="space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-20 w-full" />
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
            <h2 className="text-xl font-semibold">Results for {input}</h2>
            <Badge variant="secondary">Confidence: {data.confidence}%</Badge>
            <div className="ml-auto flex items-center gap-2">
              <ExportDropdown data={data} />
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
