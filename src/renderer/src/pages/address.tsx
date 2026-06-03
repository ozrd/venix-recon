import { useState } from 'react'
import { useAddressLookup } from '../hooks/use-scanners'
import { useAddFavorite } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { MapDisplay } from '../components/map-display'
import type { AddressInfo } from '@shared/types'

export function AddressPage(): JSX.Element {
  const [input, setInput] = useState('')
  const [favSaved, setFavSaved] = useState(false)
  const { mutate, data, isPending, error } = useAddressLookup()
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
        <h1 className="text-2xl font-bold">Address Lookup</h1>
        <p className="text-muted-foreground">Geocode an address or reverse geocode coordinates</p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          placeholder="Enter address or lat,lon coordinates"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Looking up...' : 'Lookup'}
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

      {data && data.sources[0] && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Results</h2>
            <div className="flex items-center gap-2">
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
                    { label: `Address: ${input}`, scanType: 'address', input },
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
              <CardTitle>Geocoding Result</CardTitle>
            </CardHeader>
            <CardContent>
              <AddressDisplay data={data.sources[0].data as unknown as AddressInfo} />
            </CardContent>
          </Card>
          {(() => {
            const addrData = data.sources[0].data as unknown as AddressInfo
            if (addrData.lat != null && addrData.lon != null) {
              return <MapDisplay lat={addrData.lat} lon={addrData.lon} className="mt-4" />
            }
            return null
          })()}
        </>
      )}
    </div>
  )
}

function AddressDisplay({ data }: { data: AddressInfo }): JSX.Element {
  const rows = [
    { label: 'Address', value: data.displayName },
    { label: 'Street', value: data.street },
    { label: 'City', value: data.city },
    { label: 'Region', value: data.region },
    { label: 'Country', value: data.country },
    { label: 'Postal Code', value: data.postalCode },
    { label: 'Latitude', value: data.lat.toString() },
    { label: 'Longitude', value: data.lon.toString() },
    { label: 'Confidence', value: `${data.confidence}%` }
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
