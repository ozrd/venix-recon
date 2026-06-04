import { useState } from 'react'
import { useAllScanners } from '../hooks/use-scanners'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Progress } from '../components/ui/progress'
import { Skeleton } from '../components/ui/skeleton'
import type { ModuleResult } from '@shared/types'

const moduleLabels: Record<string, string> = {
  ip: 'IP Lookup',
  username: 'Username Search',
  address: 'Address Geocode',
  dns: 'DNS Lookup',
  email: 'Email Check'
}

const modulePlaceholders: Record<string, string> = {
  ip: 'e.g. 8.8.8.8',
  username: 'e.g. torvalds',
  address: 'e.g. 1600 Amphitheatre Parkway',
  dns: 'e.g. google.com',
  email: 'e.g. test@example.com'
}

export function ReconReportPage(): JSX.Element {
  const { progressMap, isRunning, report, runAll, reset } = useAllScanners()
  const [inputs, setInputs] = useState<Record<string, string>>({
    ip: '',
    username: '',
    address: '',
    dns: '',
    email: ''
  })

  const hasAny = Object.values(inputs).some((v) => v.trim().length > 0)

  const handleInput = (key: string, value: string): void => {
    setInputs((prev) => ({ ...prev, [key]: value }))
  }

  const handleRunAll = (): void => {
    const filtered: Record<string, string> = {}
    for (const [key, value] of Object.entries(inputs)) {
      if (value.trim()) {
        filtered[key] = value.trim()
      }
    }
    void runAll(filtered)
  }

  const handleReset = (): void => {
    setInputs({ ip: '', username: '', address: '', dns: '', email: '' })
    reset()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Unified Recon Report</h1>
          <p className="text-muted-foreground">Run multiple scanners in parallel and aggregate results</p>
        </div>
        <div className="flex items-center gap-2" aria-live="polite" role="status">
          {report && (
            <Button variant="outline" size="sm" onClick={() => { void window.electronAPI.export.json(report as never) }}>
              Export Report
            </Button>
          )}
          {report && (
            <Button variant="ghost" size="sm" onClick={handleReset}>
              New Scan
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inputs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            {Object.keys(moduleLabels).map((key) => (
              <div key={key} className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">{moduleLabels[key]}</label>
                <Input
                  placeholder={modulePlaceholders[key]}
                  value={inputs[key] ?? ''}
                  onChange={(e) => handleInput(key, e.target.value)}
                  disabled={isRunning}
                />
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <Button onClick={handleRunAll} disabled={isRunning || !hasAny}>
              {isRunning ? 'Running...' : '▶ Run All'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isRunning && (
        <div aria-live="polite" role="status" className="space-y-3">
          {Object.entries(moduleLabels).map(([key]) => {
            const prog = progressMap[key]
            if (!prog) return null
            return (
              <Card key={key}>
                <CardContent className="pt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium">{moduleLabels[key]}</span>
                    <Badge
                      variant={
                        prog.status === 'completed' ? 'default' :
                        prog.status === 'failed' ? 'destructive' : 'secondary'
                      }
                    >
                      {prog.status}
                    </Badge>
                  </div>
                  <Progress value={prog.progress} className="h-2" />
                  <p className="mt-1 text-xs text-muted-foreground">{prog.message}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {report && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Results Summary</h2>
          {Object.entries(report.modules).length === 0 && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-muted-foreground">No modules were run</p>
              </CardContent>
            </Card>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(report.modules).map(([key, mod]) => (
              <ModuleResultCard key={key} moduleKey={key} mod={mod} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function ModuleResultCard({ moduleKey, mod }: { moduleKey: string; mod: ModuleResult }): JSX.Element {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card className={mod.status === 'failed' ? 'border-destructive' : undefined}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <span>{moduleLabels[moduleKey] ?? moduleKey}</span>
          <Badge
            variant={
              mod.status === 'completed' ? 'default' :
              mod.status === 'failed' ? 'destructive' : 'secondary'
            }
          >
            {mod.status}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-2 text-xs text-muted-foreground">{mod.input}</p>
        {mod.status === 'completed' && mod.result && (
          <div className="space-y-1 text-sm">
            <p>Confidence: {mod.result.confidence}%</p>
            <p>Sources: {mod.result.sources.length}</p>
            <p>Cross-verified: {mod.result.crossVerified ? 'Yes' : 'No'}</p>
            <Button variant="ghost" size="sm" className="mt-2 h-auto p-0 text-xs text-primary" onClick={() => setExpanded(!expanded)}>
              {expanded ? 'Hide details' : 'Show details'}
            </Button>
            {expanded && (
              <pre className="mt-2 max-h-48 overflow-auto rounded bg-muted p-2 text-xs">
                {JSON.stringify(mod.result, null, 2)}
              </pre>
            )}
          </div>
        )}
        {mod.status === 'failed' && mod.error && (
          <p className="text-xs text-destructive">{mod.error}</p>
        )}
        {mod.status === 'pending' && <Skeleton className="h-4 w-24" />}
      </CardContent>
    </Card>
  )
}
