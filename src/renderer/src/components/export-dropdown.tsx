import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu'
import { Button } from './ui/button'
import type { ScanResult, AggregatedReport } from '@shared/types'

interface ExportDropdownProps {
  data: ScanResult | AggregatedReport
}

export function ExportDropdown({ data }: ExportDropdownProps): JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">Export ▾</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => window.electronAPI.export.json(data as unknown as ScanResult)}>
          JSON
        </DropdownMenuItem>
        {'scanType' in data && (
          <DropdownMenuItem onClick={() => window.electronAPI.export.csv(data)}>
            CSV
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => window.electronAPI.export.pdf(data as unknown as ScanResult)}>
          PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
