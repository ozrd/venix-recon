import { useState, useEffect, useCallback } from 'react'
import { Sidebar } from './components/sidebar'
import { TopBar } from './components/top-bar'
import { DashboardPage } from './pages/dashboard'
import { ReconReportPage } from './pages/recon-report'
import { IpLookupPage } from './pages/ip-lookup'
import { UsernamePage } from './pages/username'
import { AddressPage } from './pages/address'
import { DnsPage } from './pages/dns'
import { EmailPage } from './pages/email'
import { HistoryPage } from './pages/history'
import { FavoritesPage } from './pages/favorites'
import { SettingsPage } from './pages/settings'
import { cn } from './lib/utils'

const pages: Record<string, () => JSX.Element> = {
  dashboard: DashboardPage,
  'recon-report': ReconReportPage,
  'ip-lookup': IpLookupPage,
  username: UsernamePage,
  address: AddressPage,
  dns: DnsPage,
  email: EmailPage,
  history: HistoryPage,
  favorites: FavoritesPage,
  settings: SettingsPage
}

const scannerPageKeys: Record<string, string> = {
  '1': 'ip-lookup',
  '2': 'username',
  '3': 'address',
  '4': 'dns',
  '5': 'email'
}

export function App(): JSX.Element {
  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const PageComponent = pages[activePage] ?? DashboardPage

  const focusSearchInput = useCallback((): void => {
    const main = document.querySelector('main')
    if (!main) return
    const input = main.querySelector<HTMLInputElement>('input[type="text"], input[type="search"]')
    input?.focus()
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'k' && e.ctrlKey) {
        e.preventDefault()
        focusSearchInput()
        return
      }

      if (e.ctrlKey && scannerPageKeys[e.key]) {
        e.preventDefault()
        setActivePage(scannerPageKeys[e.key]!)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [focusSearchInput])

  return (
    <div className="flex h-screen bg-background">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        isOpen={sidebarOpen}
      />
      <div
        className={cn(
          'flex flex-1 flex-col transition-all duration-300',
          sidebarOpen ? 'md:ml-56' : 'md:ml-16'
        )}
      >
        <TopBar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 overflow-auto p-6">
          <PageComponent />
        </main>
      </div>
    </div>
  )
}
