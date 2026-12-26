'use client'
import { useMemo } from 'react'
import { cn, STATUS_LABELS, STATUS_COLORS, timeAgo, formatPhone } from '@/lib/utils'
import type { Lead, LeadStatus } from '@/lib/types'

const COLUMNS: LeadStatus[] = ['new', 'follow_up', 'demo_scheduled', 'enrolled', 'cold']

const COLUMN_COLORS: Record<LeadStatus, string> = {
  new:            'bg-blue-50 border-blue-200',
  follow_up:      'bg-yellow-50 border-yellow-200',
  demo_scheduled: 'bg-purple-50 border-purple-200',
  enrolled:       'bg-green-50 border-green-200',
  cold:           'bg-gray-50 border-gray-200',
}

const COLUMN_HEADER: Record<LeadStatus, string> = {
  new:            'text-blue-700 bg-blue-100',
  follow_up:      'text-yellow-700 bg-yellow-100',
  demo_scheduled: 'text-purple-700 bg-purple-100',
  enrolled:       'text-green-700 bg-green-100',
  cold:           'text-gray-600 bg-gray-100',
}

interface LeadKanbanProps {
  leads: Lead[]
  onSelect: (lead: Lead) => void
  onStatusChange: (id: string, status: LeadStatus) => void
}

export function LeadKanban({ leads, onSelect, onStatusChange }: LeadKanbanProps) {
  const byStatus = useMemo(() => {
    const map: Record<string, Lead[]> = {}
    COLUMNS.forEach(s => { map[s] = [] })
    leads.forEach(l => {
      if (map[l.status]) map[l.status].push(l)
      else map['new'].push(l)
    })
    return map
  }, [leads])

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {COLUMNS.map(status => (
        <div key={status} className="flex-shrink-0 w-64">
          {/* Column header */}
          <div className={cn('flex items-center justify-between px-3 py-2 rounded-lg mb-3', COLUMN_COLORS[status], 'border')}>
            <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-md', COLUMN_HEADER[status])}>
              {STATUS_LABELS[status]}
            </span>
            <span className="text-xs font-bold text-gray-500 tabular-nums">
              {byStatus[status].length}
            </span>
          </div>

          {/* Cards */}
          <div className="flex flex-col gap-2">
            {byStatus[status].map(lead => (
              <div
                key={lead.id}
                onClick={() => onSelect(lead)}
                className="bg-white rounded-xl border border-gray-100 shadow-card p-3 cursor-pointer hover:shadow-card-md hover:border-gray-200 transition-all group"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-500 flex-shrink-0">
                      {(lead.name || lead.phone)[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {lead.name || 'Unknown'}
                      </p>
                      <p className="text-xs text-gray-400 truncate font-mono">
                        {formatPhone(lead.phone)}
                      </p>
                    </div>
                  </div>
                </div>

                {lead.course_interest && (
                  <span className="inline-block text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full mb-2">
                    {lead.course_interest}
                  </span>
                )}

                <p className="text-xs text-gray-400">{timeAgo(lead.last_message_at)}</p>

                {/* Quick status move buttons */}
                <div className="mt-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {COLUMNS.filter(s => s !== status).slice(0, 2).map(s => (
                    <button
                      key={s}
                      onClick={e => { e.stopPropagation(); onStatusChange(lead.id, s) }}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                    >
                      → {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {byStatus[status].length === 0 && (
              <div className="rounded-xl border-2 border-dashed border-gray-200 p-4 text-center">
                <p className="text-xs text-gray-400">No leads</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
