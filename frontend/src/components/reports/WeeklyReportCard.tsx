import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import type { WeeklyReport } from '@/lib/types'

interface MetricRowProps {
  label: string
  value: number
  prev?: number
}

function MetricRow({ label, value, prev }: MetricRowProps) {
  const delta = prev !== undefined ? value - prev : null
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-none">
      <span className="text-sm text-gray-600">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-sm font-bold text-gray-900 tabular-nums">{value}</span>
        {delta !== null && (
          <span className={`flex items-center gap-0.5 text-xs font-medium ${delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-500' : 'text-gray-400'}`}>
            {delta > 0 ? <TrendingUp size={11} /> : delta < 0 ? <TrendingDown size={11} /> : <Minus size={11} />}
            {Math.abs(delta)}
          </span>
        )}
      </div>
    </div>
  )
}

export function WeeklyReportCard({ report }: { report: WeeklyReport }) {
  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Weekly Summary</h3>
        <span className="text-xs text-gray-400 font-mono">
          {report.week_start} → {report.week_end}
        </span>
      </div>

      <MetricRow label="New leads this week" value={report.new_leads} />
      <MetricRow label="Follow-up messages sent" value={report.follow_ups_sent} />
      <MetricRow label="Demo classes scheduled" value={report.demos_scheduled} />
      <MetricRow label="Students enrolled" value={report.enrolled} />
      <MetricRow label="Total leads (all time)" value={report.total_leads} />
    </Card>
  )
}
