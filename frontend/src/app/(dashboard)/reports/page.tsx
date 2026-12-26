'use client'
import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { reportsApi } from '@/lib/api'
import { TopBar } from '@/components/layout/TopBar'
import { Card, StatCard } from '@/components/ui/Card'
import { WeeklyReportCard } from '@/components/reports/WeeklyReportCard'
import { StatsExport } from '@/components/reports/StatsExport'
import { PageSpinner } from '@/components/ui/Spinner'
import { Users, TrendingUp, Bell, Award } from 'lucide-react'
import type { DashboardStats, WeeklyReport } from '@/lib/types'
import { STATUS_LABELS } from '@/lib/utils'

const BAR_COLORS: Record<string, string> = {
  new: '#3b82f6',
  follow_up: '#f59e0b',
  demo_scheduled: '#8b5cf6',
  enrolled: '#10b981',
  cold: '#d1d5db',
}

export default function ReportsPage() {
  const [stats, setStats]   = useState<DashboardStats | null>(null)
  const [report, setReport] = useState<WeeklyReport | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      reportsApi.stats(),
      reportsApi.weekly(),
    ]).then(([s, r]) => {
      setStats(s.data)
      setReport(r.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <PageSpinner />

  const statusChartData = report
    ? Object.entries(report.status_breakdown).map(([key, value]) => ({
        name: STATUS_LABELS[key as keyof typeof STATUS_LABELS] || key,
        value,
        key,
      }))
    : []

  const conversionRate = stats && stats.total_leads > 0
    ? Math.round((stats.enrolled_total / stats.total_leads) * 100)
    : 0

  return (
    <>
      <TopBar
        title="Reports"
        subtitle="Performance overview for your coaching centre"
        actions={<StatsExport />}
      />

      {/* Headline stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Leads"    value={stats?.total_leads ?? 0}      icon={Users}     color="brand" />
        <StatCard label="Enrolled Total" value={stats?.enrolled_total ?? 0}   icon={Award}     color="green" delta={`${conversionRate}% conversion`} />
        <StatCard label="Active Follow-ups" value={stats?.active_follow_ups ?? 0} icon={Bell}  color="amber" />
        <StatCard label="New This Week"  value={stats?.leads_this_week ?? 0}  icon={TrendingUp} color="purple" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* Status breakdown bar chart */}
        <Card>
          <h3 className="font-semibold text-gray-900 mb-4">Leads by Status</h3>
          {statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statusChartData} barCategoryGap="30%">
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #f3f4f6', fontSize: 12 }}
                  cursor={{ fill: '#f9fafb' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {statusChartData.map((entry, i) => (
                    <Cell key={i} fill={BAR_COLORS[entry.key] || '#e5e7eb'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-sm text-gray-400">
              No data yet — leads will appear here as they come in
            </div>
          )}
        </Card>

        {/* Weekly summary */}
        {report && <WeeklyReportCard report={report} />}
      </div>

      {/* Conversion funnel */}
      {report && (
        <Card>
          <h3 className="font-semibold text-gray-900 mb-4">Conversion Funnel (This Week)</h3>
          <div className="flex items-end gap-3 h-24">
            {[
              { label: 'Inquired', value: report.new_leads, color: 'bg-blue-400' },
              { label: 'Followed Up', value: report.follow_ups_sent, color: 'bg-yellow-400' },
              { label: 'Demo Booked', value: report.demos_scheduled, color: 'bg-purple-400' },
              { label: 'Enrolled', value: report.enrolled, color: 'bg-green-500' },
            ].map(({ label, value, color }) => {
              const max = Math.max(report.new_leads, 1)
              const pct = Math.round((value / max) * 100)
              return (
                <div key={label} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-sm font-bold text-gray-900 tabular-nums">{value}</span>
                  <div className="w-full bg-gray-100 rounded-lg overflow-hidden" style={{ height: '60px' }}>
                    <div
                      className={`w-full ${color} rounded-lg transition-all duration-700`}
                      style={{ height: `${pct}%`, marginTop: `${100 - pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 text-center">{label}</span>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </>
  )
}
