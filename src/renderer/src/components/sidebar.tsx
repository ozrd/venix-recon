import { cn } from '../lib/utils'

interface SidebarProps {
  activePage: string
  onNavigate: (page: string) => void
  isOpen: boolean
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: '◉' },
  { id: 'recon-report', label: 'Recon Report', icon: '🎯' },
  { id: 'ip-lookup', label: 'IP Lookup', icon: '◎' },
  { id: 'username', label: 'Username', icon: '◎' },
  { id: 'address', label: 'Address', icon: '◎' },
  { id: 'dns', label: 'DNS', icon: '◎' },
  { id: 'email', label: 'Email', icon: '◎' },
  { id: 'history', label: 'History', icon: '◎' },
  { id: 'favorites', label: 'Favorites', icon: '★' },
  { id: 'settings', label: 'Settings', icon: '⚙' }
]

export function Sidebar({ activePage, onNavigate, isOpen }: SidebarProps): JSX.Element {
  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-sidebar border-r border-border transition-all duration-300',
        isOpen ? 'w-56' : 'w-0 overflow-hidden md:w-16'
      )}
    >
      <div className="flex h-14 items-center border-b border-border px-4">
        <span className={cn('text-lg font-bold', !isOpen && 'md:hidden')}>Venix Recon</span>
        <span className={cn('text-lg', isOpen && 'hidden', 'md:block')}>VR</span>
      </div>
      <nav className="p-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
              activePage === item.id
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
            )}
          >
            <span className="text-base">{item.icon}</span>
            <span className={cn(!isOpen && 'md:hidden')}>{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  )
}
