'use client'
import { useState, useCallback } from 'react'
import { Search, RefreshCw, LayoutList, LayoutGrid } from 'lucide-react'
import { Users } from 'lucide-react'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/Button'
import { LeadTable } from '@/components/leads/LeadTable'
import { LeadKanban } from '@/components/leads/LeadKanban'
import { LeadDrawer } from '@/components/leads/LeadDrawer'
import { EmptyState } from '@/components/ui/EmptyState'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/utils'
import { useLeads } from '@/hooks/useLeads'
import type { Lead, LeadStatus } from '@/lib/types'

const STATUS_FILTERS = [
  { label: 'All',          value: '' },
  { label: 'New',          value: 'new' },
  { label: 'Following Up', value: 'follow_up' },
  { label: 'Demo Booked',  value: 'demo_scheduled' },
  { label: 'Enrolled',     value: 'enrolled' },
  { label: 'Cold',         value: 'cold' },
]

type ViewMode = 'table' | 'kanban'

export default function LeadsPage() {
  const [search, setSearch]     = useState('')
  const [status, setStatus]     = useState('')
  const [selected, setSelected] = useState<Lead | null>(null)
  const [view, setView]         = useState<ViewMode>('table')

  const { leads, loading, refetch, updateLead } = useLeads({ status, search })

  const handleStatusChange = useCallback(async (id: string, newStatus: LeadStatus) => {
    await updateLead(id, { status: newStatus })
  }, [updateLead])

  return (
    <>
      <TopBar
        title="Leads"
        subtitle={`${leads.length} lead${leads.length !== 1 ? 's' : ''}${status ? ` · ${status}` : ''}`}
        actions={
          <Button variant="ghost" size="sm" onClick={refetch}>
            <RefreshCw size={14} /> Refresh
          </Button>
        }
      />

      {/* Filter bar */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-52 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or phone…"
            className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>

        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setStatus(f.value)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition-all',
                status === f.value ? 'bg-brand-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
          <Tooltip content="Table view">
            <button onClick={() => setView('table')} className={cn('p-1.5 rounded-md transition-colors', view === 'table' ? 'bg-brand-500 text-white' : 'text-gray-500 hover:bg-gray-100')}>
              <LayoutList size={14} />
            </button>
          </Tooltip>
          <Tooltip content="Kanban view">
            <button onClick={() => setView('kanban')} className={cn('p-1.5 rounded-md transition-colors', view === 'kanban' ? 'bg-brand-500 text-white' : 'text-gray-500 hover:bg-gray-100')}>
              <LayoutGrid size={14} />
            </button>
          </Tooltip>
        </div>
      </div>

      {leads.length === 0 && !loading ? (
        <EmptyState
          icon={Users}
          title="No leads found"
          description={search || status ? 'Try adjusting your filters.' : 'Once someone messages your WhatsApp number, leads will appear here automatically.'}
        />
      ) : view === 'table' ? (
        <LeadTable leads={leads} onSelect={setSelected} loading={loading} />
      ) : (
        <LeadKanban leads={leads} onSelect={setSelected} onStatusChange={handleStatusChange} />
      )}

      <LeadDrawer
        lead={selected}
        onClose={() => setSelected(null)}
        onUpdate={(updated) => setSelected(updated)}
      />
    </>
  )
}
