import { useState } from 'react'
import { useDnsLookup } from '../hooks/use-scanners'
import { useAddFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Skeleton } from '../components/ui/skeleton'
import { ExportDropdown } from '../components/export-dropdown'

const EXAMPLES = ['google.com', 'github.com', 'example.com']

export function DnsPage(): JSX.Element {
  const [input, setInput] = useState('')
  const [favSaved, setFavSaved] = useState(false)
  const { mutate, data, isPending, error } = useDnsLookup()
  const addFav = useAddFavorite()

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    if (input.trim()) {
      setFavSaved(false)
      mutate(input.trim())
    }
  }

  const hasResult = data && data.sources[0]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">DNS Lookup</h1>
        <p className="text-muted-foreground">Query DNS records for a domain</p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          placeholder="Enter domain (e.g., example.com)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Looking up...' : 'Lookup'}
        </Button>
      </form>

      {!input && !isPending && !error && !hasResult && (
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

      {hasResult && (
        <div aria-live="polite" role="region" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Results</h2>
            <div className="flex items-center gap-2">
              <ExportDropdown data={data!} />
              <Button
                variant="outline"
                size="sm"
                disabled={addFav.isPending || favSaved}
                onClick={() => {
                  addFav.mutate(
                    { label: `DNS: ${input}`, scanType: 'dns', input },
                    { onSuccess: () => setFavSaved(true) }
                  )
                }}
              >
                {favSaved ? '★ Saved' : '☆ Save'}
              </Button>
            </div>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                DNS Records for {input}
                <Badge variant="secondary">{data!.confidence}%</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DnsDisplay data={data!.sources[0]!.data as Record<string, unknown>} />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

function DnsDisplay({ data }: { data: Record<string, unknown> }): JSX.Element {
  const records = data.records as Record<string, string[]> | undefined
  const soa = data.soa as Record<string, string> | undefined

  if (!records || Object.keys(records).length === 0) {
    return (
      <p className="text-muted-foreground">No DNS records found</p>
    )
  }

  return (
    <div className="space-y-4">
      {Object.entries(records).map(([type, values]) => (
        <div key={type}>
          <h3 className="mb-1 text-sm font-semibold uppercase text-muted-foreground">{type} Records</h3>
          <div className="space-y-1">
            {(values as string[]).map((value, i) => (
              <code key={i} className="block rounded bg-muted px-2 py-1 text-xs">
                {value}
              </code>
            ))}
          </div>
        </div>
      ))}
      {soa && (
        <div>
          <h3 className="mb-1 text-sm font-semibold uppercase text-muted-foreground">SOA Record</h3>
          <div className="grid grid-cols-2 gap-1 text-xs">
            {Object.entries(soa).map(([key, value]) => (
              <div key={key}>
                <span className="text-muted-foreground">{key}: </span>
                <span>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
