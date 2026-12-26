'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Phone, BookOpen, Calendar, Clock, MessageCircle, Edit3, Save, Trash2 } from 'lucide-react'
import { leadsApi } from '@/lib/api'
import { TopBar } from '@/components/layout/TopBar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { PageSpinner } from '@/components/ui/Spinner'
import { timeAgo, formatDate, formatPhone, STATUS_LABELS } from '@/lib/utils'
import type { Lead, Message, LeadStatus } from '@/lib/types'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))

export default function LeadDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [lead, setLead]         = useState<Lead | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading]   = useState(true)
  const [editing, setEditing]   = useState(false)
  const [saving, setSaving]     = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Editable state
  const [name, setName]               = useState('')
  const [status, setStatus]           = useState<LeadStatus>('new')
  const [courseInterest, setCourse]   = useState('')
  const [notes, setNotes]             = useState('')

  useEffect(() => {
    Promise.all([
      leadsApi.get(params.id),
      leadsApi.messages(params.id),
    ]).then(([leadRes, msgsRes]) => {
      const l = leadRes.data
      setLead(l)
      setMessages(msgsRes.data)
      setName(l.name || '')
      setStatus(l.status as LeadStatus)
      setCourse(l.course_interest || '')
      setNotes(l.notes || '')
    }).catch(() => {
      toast.error('Lead not found')
      router.push('/leads')
    }).finally(() => setLoading(false))
  }, [params.id, router])

  async function handleSave() {
    if (!lead) return
    setSaving(true)
    try {
      const { data } = await leadsApi.update(lead.id, { name, status, course_interest: courseInterest, notes })
      setLead(data)
      setEditing(false)
      toast.success('Lead updated')
    } catch {
      toast.error('Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!lead || !confirm('Delete this lead and all their messages?')) return
    setDeleting(true)
    try {
      await leadsApi.delete(lead.id)
      toast.success('Lead deleted')
      router.push('/leads')
    } catch {
      toast.error('Delete failed')
      setDeleting(false)
    }
  }

  if (loading) return <PageSpinner />
  if (!lead) return null

  return (
    <>
      <TopBar
        title={lead.name || formatPhone(lead.phone)}
        subtitle={`Lead · Created ${formatDate(lead.created_at)}`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft size={14} /> Back
            </Button>
            <Button variant="danger" size="sm" loading={deleting} onClick={handleDelete}>
              <Trash2 size={14} /> Delete
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left — lead info */}
        <div className="xl:col-span-1 flex flex-col gap-4">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Lead Info</h3>
              <button
                onClick={() => setEditing(e => !e)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <Edit3 size={15} />
              </button>
            </div>

            {editing ? (
              <div className="flex flex-col gap-3">
                <Input label="Name" value={name} onChange={e => setName(e.target.value)} placeholder="Student name" />
                <Input label="Course Interest" value={courseInterest} onChange={e => setCourse(e.target.value)} placeholder="e.g. JEE Mains" />
                <Select label="Status" value={status} onChange={e => setStatus(e.target.value as LeadStatus)} options={STATUS_OPTIONS} />
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1.5">Notes</label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={3}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500"
                    placeholder="Add notes…"
                  />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" loading={saving} onClick={handleSave}><Save size={13} /> Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <InfoRow icon={Phone} label="Phone">{formatPhone(lead.phone)}</InfoRow>
                <InfoRow icon={BookOpen} label="Course">{lead.course_interest || <span className="text-gray-400">Not specified</span>}</InfoRow>
                <InfoRow icon={Clock} label="Last Active">{timeAgo(lead.last_message_at)}</InfoRow>
                <InfoRow icon={Calendar} label="Created">{formatDate(lead.created_at, 'dd MMM yyyy, h:mm a')}</InfoRow>
                <div className="pt-1">
                  <StatusBadge status={lead.status as LeadStatus} />
                </div>
                {lead.notes && (
                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-500 font-medium mb-1">Notes</p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{lead.notes}</p>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Quick status change */}
          {!editing && (
            <Card>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Move to Stage</h3>
              <div className="grid grid-cols-2 gap-2">
                {STATUS_OPTIONS.filter(s => s.value !== lead.status).map(s => (
                  <button
                    key={s.value}
                    onClick={async () => {
                      const { data } = await leadsApi.update(lead.id, { status: s.value as LeadStatus })
                      setLead(data)
                      toast.success(`Moved to ${s.label}`)
                    }}
                    className="text-xs px-2 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors text-left"
                  >
                    → {s.label}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right — conversation */}
        <div className="xl:col-span-2">
          <Card padding={false}>
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
              <MessageCircle size={16} className="text-gray-400" />
              <h3 className="font-semibold text-gray-900">Conversation</h3>
              <span className="ml-auto text-xs text-gray-400 tabular-nums">{messages.length} messages</span>
            </div>
            <div className="p-5 flex flex-col gap-3 max-h-[600px] overflow-y-auto">
              {messages.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-12">No messages yet</p>
              ) : (
                messages.map(msg => (
                  <div key={msg.id} className={cn('flex', msg.direction === 'inbound' ? 'justify-start' : 'justify-end')}>
                    <div className={cn(
                      'max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
                      msg.direction === 'inbound'
                        ? 'bg-gray-100 text-gray-800 rounded-tl-sm'
                        : 'bg-brand-500 text-white rounded-tr-sm'
                    )}>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      <p className={cn('text-[10px] mt-1.5', msg.direction === 'inbound' ? 'text-gray-400' : 'text-brand-200')}>
                        {formatDate(msg.created_at, 'dd MMM · h:mm a')}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}

function InfoRow({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="p-1.5 bg-gray-100 rounded-lg mt-0.5">
        <Icon size={13} className="text-gray-500" />
      </div>
      <div>
        <p className="text-xs text-gray-400 font-medium">{label}</p>
        <p className="text-sm text-gray-800 font-medium">{children}</p>
      </div>
    </div>
  )
}
