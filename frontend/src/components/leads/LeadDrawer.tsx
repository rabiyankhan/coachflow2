'use client'
import { useState, useEffect } from 'react'
import { X, Phone, BookOpen, Clock, MessageCircle, ChevronDown } from 'lucide-react'
import { leadsApi } from '@/lib/api'
import { cn, timeAgo, formatDate, formatPhone, STATUS_LABELS } from '@/lib/utils'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { Lead, Message, LeadStatus } from '@/lib/types'
import toast from 'react-hot-toast'

const STATUSES: LeadStatus[] = ['new', 'follow_up', 'demo_scheduled', 'enrolled', 'cold']

interface LeadDrawerProps {
  lead: Lead | null
  onClose: () => void
  onUpdate: (lead: Lead) => void
}

export function LeadDrawer({ lead, onClose, onUpdate }: LeadDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<LeadStatus>('new')
  const [courseInterest, setCourseInterest] = useState('')

  useEffect(() => {
    if (!lead) return
    setName(lead.name || '')
    setNotes(lead.notes || '')
    setStatus(lead.status as LeadStatus)
    setCourseInterest(lead.course_interest || '')
    setLoadingMsgs(true)
    leadsApi.messages(lead.id)
      .then(r => setMessages(r.data))
      .catch(() => {})
      .finally(() => setLoadingMsgs(false))
  }, [lead?.id])

  async function handleSave() {
    if (!lead) return
    setSaving(true)
    try {
      const { data } = await leadsApi.update(lead.id, { name, notes, status, course_interest: courseInterest })
      onUpdate(data)
      toast.success('Lead updated')
    } catch {
      toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn('fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity', lead ? 'opacity-100' : 'opacity-0 pointer-events-none')}
        onClick={onClose}
      />
      {/* Drawer */}
      <div className={cn(
        'fixed top-0 right-0 h-full w-[480px] bg-white shadow-card-lg z-50 flex flex-col transition-transform duration-300',
        lead ? 'translate-x-0' : 'translate-x-full'
      )}>
        {lead && (
          <>
            {/* Header */}
            <div className="flex items-start justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-sm font-bold text-brand-600">
                  {(lead.name || lead.phone)?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">{lead.name || 'Unknown'}</h2>
                  <p className="text-xs text-gray-500">{formatPhone(lead.phone)}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {/* Meta pills */}
              <div className="px-5 py-3 flex flex-wrap gap-2 border-b border-gray-50">
                <StatusBadge status={lead.status as LeadStatus} />
                {lead.course_interest && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700">
                    <BookOpen size={11} /> {lead.course_interest}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                  <Clock size={11} /> {timeAgo(lead.last_message_at)}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                  Lead since {formatDate(lead.created_at, 'dd MMM')}
                </span>
              </div>

              {/* Editable fields */}
              <div className="px-5 py-4 border-b border-gray-100 flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Name" value={name} onChange={e => setName(e.target.value)} placeholder="Student name" />
                  <Input label="Course Interest" value={courseInterest} onChange={e => setCourseInterest(e.target.value)} placeholder="e.g. JEE Mains" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1.5">Status</label>
                  <div className="relative">
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value as LeadStatus)}
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      {STATUSES.map(s => (
                        <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-3 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1.5">Notes</label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={2}
                    placeholder="Add notes about this lead…"
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <Button size="sm" onClick={handleSave} loading={saving}>Save changes</Button>
              </div>

              {/* Chat history */}
              <div className="px-5 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <MessageCircle size={14} className="text-gray-400" />
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Conversation</h3>
                  <span className="ml-auto text-xs text-gray-400">{messages.length} messages</span>
                </div>

                {loadingMsgs ? (
                  <div className="flex justify-center py-8">
                    <div className="w-5 h-5 border-2 border-brand-300 border-t-brand-500 rounded-full animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">No messages yet</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {messages.map(msg => (
                      <div key={msg.id} className={cn('flex', msg.direction === 'inbound' ? 'justify-start' : 'justify-end')}>
                        <div className={cn(
                          'max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed',
                          msg.direction === 'inbound'
                            ? 'bg-gray-100 text-gray-800 rounded-tl-sm'
                            : 'bg-brand-500 text-white rounded-tr-sm'
                        )}>
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          <p className={cn('text-[10px] mt-1', msg.direction === 'inbound' ? 'text-gray-400' : 'text-brand-200')}>
                            {timeAgo(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
