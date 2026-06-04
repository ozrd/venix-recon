import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Switch } from '../components/ui/switch'
import { Label } from '../components/ui/label'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { useTheme } from '../lib/theme-provider'
import { useApiKey, useSetApiKey } from '../hooks/use-db'
import { queryKeys } from '../lib/query-keys'

function ApiKeyField({ provider, label }: { provider: string; label: string }): JSX.Element {
  const { data: storedKey } = useApiKey(provider)
  const setKey = useSetApiKey()
  const [value, setValue] = useState('')
  const [dirty, setDirty] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    if (storedKey && !dirty) {
      setValue(storedKey)
    }
  }, [storedKey, dirty])

  const handleTest = async (): Promise<void> => {
    const keyToTest = value || storedKey
    if (!keyToTest) return
    setTesting(true)
    setTestResult(null)
    try {
      const result = await window.electronAPI.settings.testApiKey(provider, keyToTest)
      setTestResult(result)
    } catch (err) {
      setTestResult({ ok: false, message: (err as Error).message })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          type="password"
          placeholder={storedKey ? '*****' : `Enter ${label} API key`}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setDirty(true)
            setTestResult(null)
          }}
          className="max-w-md"
        />
        <Button
          size="sm"
          disabled={setKey.isPending || !value}
          onClick={() => {
            setKey.mutate(
              { provider, key: value },
              { onSuccess: () => setDirty(false) }
            )
          }}
        >
          {setKey.isPending ? 'Saving...' : 'Save'}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={testing || (!value && !storedKey)}
          onClick={handleTest}
        >
          {testing ? 'Testing...' : 'Test'}
        </Button>
        {storedKey && (
          <Button
            size="sm"
            variant="outline"
            disabled={setKey.isPending}
            onClick={() => {
              setValue('')
              setDirty(true)
              setTestResult(null)
              setKey.mutate(
                { provider, key: '' },
                { onSuccess: () => setDirty(false) }
              )
            }}
          >
            Clear
          </Button>
        )}
      </div>
      {testResult && (
        <p className={`text-xs ${testResult.ok ? 'text-green-600' : 'text-destructive'}`}>
          {testResult.ok ? '✓' : '✗'} {testResult.message}
        </p>
      )}
      {!testResult && (
        <p className="text-xs text-muted-foreground">
          {storedKey ? 'API key is set and encrypted' : `Optional: provides enhanced ${label} data`}
        </p>
      )}
    </div>
  )
}

function CacheTtlField(): JSX.Element {
  const queryClient = useQueryClient()
  const { data: storedTtl } = useQuery({
    queryKey: queryKeys.settings.byKey('cache_ttl'),
    queryFn: () => window.electronAPI.settings.get('cache_ttl')
  })
  const setTtl = useMutation({
    mutationFn: (value: string) => window.electronAPI.settings.set('cache_ttl', value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.settings.all })
  })
  const [value, setValue] = useState('')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (storedTtl && !dirty) {
      setValue(storedTtl)
    }
  }, [storedTtl, dirty])

  return (
    <div className="space-y-2">
      <Label>Cache TTL (seconds)</Label>
      <div className="flex gap-2">
        <Input
          type="number"
          placeholder={storedTtl ?? '3600'}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setDirty(true)
          }}
          className="max-w-xs"
          min={60}
          max={86400}
        />
        <Button
          size="sm"
          disabled={setTtl.isPending || !value}
          onClick={() => {
            setTtl.mutate(value, { onSuccess: () => setDirty(false) })
          }}
        >
          {setTtl.isPending ? 'Saving...' : 'Save'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        How long (in seconds) scan results are cached. Default: 3600 (1 hour).
      </p>
    </div>
  )
}

export function SettingsPage(): JSX.Element {
  const { setTheme, resolvedTheme } = useTheme()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure application preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Dark Mode</Label>
              <p className="text-sm text-muted-foreground">Toggle dark/light theme</p>
            </div>
            <Switch
              checked={resolvedTheme === 'dark'}
              onCheckedChange={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cache</CardTitle>
        </CardHeader>
        <CardContent>
          <CacheTtlField />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>API Keys</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            API keys are stored encrypted on your device. Configure API keys for
            enhanced scanning.
          </p>
          <ApiKeyField provider="ipinfo.io" label="ipinfo.io" />
          <ApiKeyField provider="hunter.io" label="Hunter.io" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-muted-foreground">Version: </span>1.0.0
            </p>
            <p>
              <span className="text-muted-foreground">Engine: </span>Venix Recon Engine
            </p>
            <p className="text-muted-foreground">
              Open-source OSINT desktop application
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
