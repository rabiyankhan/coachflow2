'use client'
import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { leadsApi } from '@/lib/api'
import { formatDate, STATUS_LABELS } from '@/lib/utils'
import type { Lead } from '@/lib/types'
import toast from 'react-hot-toast'

function leadsToCSV(leads: Lead[]): string {
  const headers = ['Name', 'Phone', 'Course Interest', 'Status', 'Last Active', 'Created At', 'Notes']
  const rows = leads.map(l => [
    l.name || '',
    l.phone,
    l.course_interest || '',
    STATUS_LABELS[l.status as keyof typeof STATUS_LABELS] || l.status,
    formatDate(l.last_message_at),
    formatDate(l.created_at),
    (l.notes || '').replace(/,/g, ';'),
  ])
  return [headers, ...rows].map(r => r.join(',')).join('\n')
}

function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function StatsExport() {
  const [exporting, setExporting] = useState(false)

  async function handleExport() {
    setExporting(true)
    try {
      const { data } = await leadsApi.list({ limit: 1000 })
      const csv = leadsToCSV(data)
      const filename = `coachflow-leads-${new Date().toISOString().split('T')[0]}.csv`
      downloadCSV(csv, filename)
      toast.success(`Exported ${data.length} leads`)
    } catch {
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={handleExport} loading={exporting}>
      <Download size={14} /> Export CSV
    </Button>
  )
}
