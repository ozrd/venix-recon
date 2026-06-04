import { useRef, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useHistory, useClearHistory } from '../hooks/use-db'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'

export function HistoryPage(): JSX.Element {
  const { data, isLoading } = useHistory()
  const clearHistory = useClearHistory()
  const scrollRef = useRef<HTMLDivElement>(null)

  const virtualizer = useVirtualizer({
    count: data?.length ?? 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: useCallback(() => 100, []),
    overscan: 5
  })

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

      {data && data.length > 0 && (
        <div ref={scrollRef} className="max-h-[70vh] overflow-auto">
          <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const result = data[virtualItem.index]
              if (!result) return null
              return (
                <div
                  key={result.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualItem.size}px`,
                    transform: `translateY(${virtualItem.start}px)`
                  }}
                >
                  <Card className="mb-3">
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
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
