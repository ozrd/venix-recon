import { useState } from 'react'
import { useIpLookup } from '../hooks/use-scanners'
import { useAddFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Skeleton } from '../components/ui/skeleton'
import { MapDisplay } from '../components/map-display'
import { ExportDropdown } from '../components/export-dropdown'
import type { IpInfo } from '@shared/types'

const EXAMPLES = ['8.8.8.8', '1.1.1.1', '208.67.222.222']

export function IpLookupPage(): JSX.Element {
  const [input, setInput] = useState('')
  const [favSaved, setFavSaved] = useState(false)
  const { mutate, data, isPending, error } = useIpLookup()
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
        <h1 className="text-2xl font-bold">IP Lookup</h1>
        <p className="text-muted-foreground">Geolocate and gather information about an IP address</p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          placeholder="Enter IP address (e.g., 8.8.8.8)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Scanning...' : 'Scan'}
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

      {hasResult && (
        <div aria-live="polite" role="region" className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">Results</h2>
            {data!.crossVerified && <Badge variant="default">Cross-verified</Badge>}
            <Badge variant="secondary">Confidence: {data!.confidence}%</Badge>
            <div className="ml-auto flex items-center gap-2">
              <ExportDropdown data={data!} />
              <Button
                variant="outline"
                size="sm"
                disabled={addFav.isPending || favSaved}
                onClick={() => {
                  addFav.mutate(
                    { label: `IP: ${input}`, scanType: 'ip', input },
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
              <CardTitle>Location & Network Info</CardTitle>
            </CardHeader>
            <CardContent>
              <IpResultDisplay data={data!.sources[0]!.data as unknown as IpInfo} />
            </CardContent>
          </Card>
          {(() => {
            const ipData = data!.sources[0]!.data as unknown as IpInfo
            if (ipData.lat != null && ipData.lon != null) {
              return <MapDisplay lat={ipData.lat} lon={ipData.lon} zoom={8} className="mt-4" />
            }
            return null
          })()}
        </div>
      )}
    </div>
  )
}

function IpResultDisplay({ data }: { data: IpInfo }): JSX.Element {
  const rows = [
    { label: 'IP', value: data.ip },
    { label: 'Country', value: data.country },
    { label: 'Region', value: data.region },
    { label: 'City', value: data.city },
    { label: 'ZIP', value: data.zip },
    { label: 'Latitude', value: data.lat?.toString() },
    { label: 'Longitude', value: data.lon?.toString() },
    { label: 'ISP', value: data.isp },
    { label: 'Organization', value: data.org },
    { label: 'ASN', value: data.asn },
    { label: 'Timezone', value: data.timezone }
  ]

  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
      {rows.map((row) => (
        row.value ? (
          <div key={row.label} className="space-y-1">
            <p className="text-xs text-muted-foreground">{row.label}</p>
            <p className="text-sm font-medium">{row.value}</p>
          </div>
        ) : null
      ))}
    </div>
  )
}
