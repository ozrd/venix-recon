import { useHistory, useClearHistory } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'

export function HistoryPage(): JSX.Element {
  const { data, isLoading } = useHistory()
  const clearHistory = useClearHistory()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Scan History</h1>
          <p className="text-muted-foreground">Previous scan results</p>
        </div>
        {data && data.length > 0 && (
          <Button
            variant="destructive"
            size="sm"
            disabled={clearHistory.isPending}
            onClick={() => clearHistory.mutate()}
          >
            {clearHistory.isPending ? 'Clearing...' : 'Clear All'}
          </Button>
        )}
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
            <p className="text-muted-foreground">No scan history yet</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {data?.map((result) => (
          <Card key={result.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                <span>
                  {result.scanType.toUpperCase()}: {result.input}
                </span>
                <div className="flex items-center gap-2">
                  {result.crossVerified && <Badge variant="outline">Verified</Badge>}
                  <Badge variant="secondary">{result.confidence}%</Badge>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{new Date(result.timestamp).toLocaleString()}</span>
                <span>{result.sources.length} sources</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
