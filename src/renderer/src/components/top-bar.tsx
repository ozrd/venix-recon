import { useTheme } from '../lib/theme-provider'
import { Button } from './ui/button'

interface TopBarProps {
  onToggleSidebar: () => void
}

export function TopBar({ onToggleSidebar }: TopBarProps): JSX.Element {
  const { toggleTheme, resolvedTheme } = useTheme()

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center border-b border-border bg-background px-4">
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleSidebar}
        className="mr-2"
      >
        <span className="text-lg">☰</span>
      </Button>
      <div className="flex-1" />
      <Button variant="ghost" size="icon" onClick={toggleTheme}>
        <span className="text-lg">{resolvedTheme === 'dark' ? '☀' : '☾'}</span>
      </Button>
    </header>
  )
}
