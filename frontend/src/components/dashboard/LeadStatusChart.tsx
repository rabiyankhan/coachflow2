'use client'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import type { WeeklyReport } from '@/lib/types'
import { STATUS_LABELS } from '@/lib/utils'

const COLORS: Record<string, string> = {
  new:            '#3b82f6',
  follow_up:      '#f59e0b',
  demo_scheduled: '#8b5cf6',
  enrolled:       '#10b981',
  cold:           '#d1d5db',
}

export function LeadStatusChart({ report }: { report: WeeklyReport | null }) {
  if (!report) return null

  const data = Object.entries(report.status_breakdown)
    .filter(([, v]) => v > 0)
    .map(([key, value]) => ({
      name: STATUS_LABELS[key as keyof typeof STATUS_LABELS] || key,
      value,
      color: COLORS[key] || '#e5e7eb',
    }))

  if (data.length === 0) return (
    <div className="flex items-center justify-center h-40 text-sm text-gray-400">No data yet</div>
  )

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip formatter={(v: number) => [v, 'Leads']} />
        <Legend
          iconType="circle"
          iconSize={8}
          formatter={(value) => <span className="text-xs text-gray-600">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
