import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'

const quickActions = [
  { label: 'IP Lookup', page: 'ip-lookup', description: 'Geolocate an IP address' },
  { label: 'Username Search', page: 'username', description: 'Find accounts across platforms' },
  { label: 'Address Geocode', page: 'address', description: 'Geocode an address or coordinates' },
  { label: 'DNS Lookup', page: 'dns', description: 'Query DNS records' },
  { label: 'Email Check', page: 'email', description: 'Check email breaches' }
]

export function DashboardPage(): JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Venix Recon</h1>
        <p className="text-muted-foreground">Open-source intelligence gathering tool</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {quickActions.map((action) => (
          <Card key={action.page} className="cursor-pointer transition-colors hover:bg-accent/50">
            <CardHeader>
              <CardTitle className="text-lg">{action.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{action.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
