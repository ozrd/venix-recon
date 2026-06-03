import { useState } from 'react'
import { Sidebar } from './components/sidebar'
import { TopBar } from './components/top-bar'
import { DashboardPage } from './pages/dashboard'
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
  'ip-lookup': IpLookupPage,
  username: UsernamePage,
  address: AddressPage,
  dns: DnsPage,
  email: EmailPage,
  history: HistoryPage,
  favorites: FavoritesPage,
  settings: SettingsPage
}

export function App(): JSX.Element {
  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const PageComponent = pages[activePage] ?? DashboardPage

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
