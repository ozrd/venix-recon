import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'

interface MapDisplayProps {
  lat: number
  lon: number
  zoom?: number
  className?: string
}

const defaultIcon = L.divIcon({
  className: '',
  html: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="8" fill="hsl(var(--primary))" stroke="hsl(var(--background))" stroke-width="3"/></svg>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12]
})

L.Marker.prototype.options.icon = defaultIcon

function MapBoundsUpdater({ lat, lon }: { lat: number; lon: number }): null {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lon], map.getZoom())
  }, [lat, lon, map])
  return null
}

function TileErrorCatcher({ onError }: { onError: () => void }): null {
  const map = useMap()
  useEffect(() => {
    const tileLayer = map.getPane('tilePane')?.querySelector('.leaflet-tile-loaded')
      ?.parentElement as HTMLElement | null
    if (tileLayer) {
      map.on('tileerror', () => { onError() })
    }
  }, [map, onError])
  return null
}

export function MapDisplay({ lat, lon, zoom = 12, className }: MapDisplayProps): React.JSX.Element {
  const [tileError, setTileError] = useState(false)

  if (tileError) {
    return (
      <div className={`${className ?? ''} flex h-72 items-center justify-center rounded-lg border bg-muted`}>
        <p className="text-sm text-muted-foreground">Map unavailable</p>
      </div>
    )
  }

  return (
    <div className={className}>
      <MapContainer
        center={[lat, lon]}
        zoom={zoom}
        className="h-72 w-full rounded-lg border"
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <TileErrorCatcher onError={() => setTileError(true)} />
        <MapBoundsUpdater lat={lat} lon={lon} />
        <Marker position={[lat, lon]} icon={defaultIcon}>
          <Popup>
            {lat.toFixed(4)}, {lon.toFixed(4)}
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  )
}
