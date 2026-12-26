'use client'
import { ChevronRight, Phone } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { timeAgo, formatPhone, getInitials } from '@/lib/utils'
import type { Lead } from '@/lib/types'

interface LeadTableProps {
  leads: Lead[]
  onSelect: (lead: Lead) => void
  loading?: boolean
}

export function LeadTable({ leads, onSelect, loading }: LeadTableProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-card overflow-hidden">
      {/* Table header */}
      <div className="grid grid-cols-[2fr_1.5fr_1.2fr_1fr_40px] gap-4 px-5 py-3 border-b border-gray-100 bg-gray-50/50">
        {['Lead', 'Course Interest', 'Status', 'Last Active', ''].map(h => (
          <span key={h} className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</span>
        ))}
      </div>

      {/* Rows */}
      <div className="divide-y divide-gray-50">
        {leads.map(lead => (
          <button
            key={lead.id}
            onClick={() => onSelect(lead)}
            className="w-full grid grid-cols-[2fr_1.5fr_1.2fr_1fr_40px] gap-4 px-5 py-3.5 text-left hover:bg-surface-50 transition-colors items-center group"
          >
            {/* Name + phone */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-500 flex-shrink-0">
                {getInitials(lead.name)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {lead.name || 'Unknown'}
                </p>
                <p className="text-xs text-gray-400 flex items-center gap-1">
                  <Phone size={10} /> {formatPhone(lead.phone)}
                </p>
              </div>
            </div>

            {/* Course interest */}
            <span className="text-sm text-gray-600 truncate">
              {lead.course_interest || <span className="text-gray-300">—</span>}
            </span>

            {/* Status */}
            <div>
              <StatusBadge status={lead.status as any} />
            </div>

            {/* Last active */}
            <span className="text-xs text-gray-400">{timeAgo(lead.last_message_at)}</span>

            {/* Arrow */}
            <ChevronRight size={15} className="text-gray-300 group-hover:text-brand-400 transition-colors" />
          </button>
        ))}
      </div>
    </div>
  )
}
