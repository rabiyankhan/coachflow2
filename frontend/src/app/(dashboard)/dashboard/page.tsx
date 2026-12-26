'use client'
import { useEffect, useState } from 'react'
import { Users, UserPlus, Bell, TrendingUp, Calendar } from 'lucide-react'
import { reportsApi, leadsApi } from '@/lib/api'
import { StatCard, Card } from '@/components/ui/Card'
import { TopBar } from '@/components/layout/TopBar'
import { LeadStatusChart } from '@/components/dashboard/LeadStatusChart'
import { LeadTable } from '@/components/leads/LeadTable'
import { LeadDrawer } from '@/components/leads/LeadDrawer'
import { useAuth } from '@/hooks/useAuth'
import { formatDate } from '@/lib/utils'
import type { DashboardStats, WeeklyReport, Lead } from '@/lib/types'

export default function DashboardPage() {
  const { tenant } = useAuth()
  const [stats, setStats]   = useState<DashboardStats | null>(null)
  const [report, setReport] = useState<WeeklyReport | null>(null)
  const [recent, setRecent] = useState<Lead[]>([])
  const [selected, setSelected] = useState<Lead | null>(null)

  useEffect(() => {
    reportsApi.stats().then(r => setStats(r.data)).catch(() => {})
    reportsApi.weekly().then(r => setReport(r.data)).catch(() => {})
    leadsApi.list({ limit: 5 }).then(r => setRecent(r.data)).catch(() => {})
  }, [])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <>
      <TopBar
        title={`${greeting()}, ${tenant?.owner_name?.split(' ')[0] || 'there'} 👋`}
        subtitle={`${formatDate(new Date().toISOString(), 'EEEE, dd MMMM yyyy')}`}
      />

      {/* Trial banner */}
      {tenant?.subscription_status === 'trial' && tenant.trial_ends_at && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-amber-800">
            <Calendar size={16} />
            <span className="text-sm font-medium">
              Free trial ends {formatDate(tenant.trial_ends_at, 'dd MMMM yyyy')} — upgrade to keep your leads.
            </span>
          </div>
          <a href="/billing" className="text-xs font-semibold text-brand-600 hover:underline whitespace-nowrap">
            Upgrade →
          </a>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Leads" value={stats?.total_leads ?? '—'} icon={Users} color="brand" delta="All time" />
        <StatCard label="New Today" value={stats?.leads_today ?? '—'} icon={UserPlus} color="green" delta="Since midnight" />
        <StatCard label="Active Follow-ups" value={stats?.active_follow_ups ?? '—'} icon={Bell} color="amber" delta="Scheduled" />
        <StatCard label="Enrolled" value={stats?.enrolled_total ?? '—'} icon={TrendingUp} color="purple" delta="All time" />
      </div>

      {/* Chart + recent */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <Card className="xl:col-span-1">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Lead Status Breakdown</h3>
          <LeadStatusChart report={report} />
          {report && (
            <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-2 gap-2">
              {[
                { label: 'New this week', value: report.new_leads },
                { label: 'Follow-ups sent', value: report.follow_ups_sent },
                { label: 'Demos booked', value: report.demos_scheduled },
                { label: 'Enrolled total', value: report.enrolled },
              ].map(({ label, value }) => (
                <div key={label} className="text-center py-2">
                  <p className="text-xl font-bold text-gray-900 tabular-nums">{value}</p>
                  <p className="text-xs text-gray-400">{label}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="xl:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700">Recent Leads</h3>
            <a href="/leads" className="text-xs text-brand-500 hover:underline">View all →</a>
          </div>
          {recent.length > 0 ? (
            <LeadTable leads={recent} onSelect={setSelected} />
          ) : (
            <Card>
              <p className="text-sm text-gray-400 text-center py-8">
                No leads yet. Once someone messages your WhatsApp, they'll appear here.
              </p>
            </Card>
          )}
        </div>
      </div>

      <LeadDrawer
        lead={selected}
        onClose={() => setSelected(null)}
        onUpdate={(updated) => {
          setSelected(updated)
          setRecent(prev => prev.map(l => l.id === updated.id ? updated : l))
        }}
      />
    </>
  )
}
