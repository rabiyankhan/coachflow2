'use client'
import { useEffect, useState } from 'react'
import { Save, Building2, Clock, HelpCircle, MessageSquare, Bot } from 'lucide-react'
import { setupApi } from '@/lib/api'
import { TopBar } from '@/components/layout/TopBar'
import { Card } from '@/components/ui/Card'
import { Input, Textarea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { WhatsAppConnect } from '@/components/setup/WhatsAppConnect'
import { CourseEditor } from '@/components/setup/CourseEditor'
import { useAuth } from '@/hooks/useAuth'
import type { TenantConfig, CourseItem, BatchTimingItem, FaqItem } from '@/lib/types'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
  { id: 'centre',   label: 'Centre Info', icon: Building2 },
  { id: 'courses',  label: 'Courses', icon: Clock },
  { id: 'faqs',     label: 'FAQs', icon: HelpCircle },
  { id: 'bot',      label: 'Bot Messages', icon: Bot },
]

export default function SetupPage() {
  const { tenant, refetch } = useAuth()
  const [activeTab, setActiveTab] = useState('whatsapp')
  const [config, setConfig]  = useState<Partial<TenantConfig>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)

  useEffect(() => {
    setupApi.getConfig()
      .then(r => setConfig(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      const { data } = await setupApi.updateConfig(config)
      setConfig(data)
      toast.success('Settings saved!')
    } catch {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  function updateBatch(i: number, key: keyof BatchTimingItem, val: string | number) {
    const batches = [...(config.batch_timings || [])]
    batches[i] = { ...batches[i], [key]: val }
    setConfig(c => ({ ...c, batch_timings: batches }))
  }

  function addBatch() {
    setConfig(c => ({ ...c, batch_timings: [...(c.batch_timings || []), { name: '', days: '', time: '', seats_available: undefined }] }))
  }

  function removeBatch(i: number) {
    setConfig(c => ({ ...c, batch_timings: (c.batch_timings || []).filter((_, idx) => idx !== i) }))
  }

  function updateFaq(i: number, key: keyof FaqItem, val: string) {
    const faqs = [...(config.custom_faqs || [])]
    faqs[i] = { ...faqs[i], [key]: val }
    setConfig(c => ({ ...c, custom_faqs: faqs }))
  }

  if (loading) return <div className="flex justify-center py-20"><div className="w-6 h-6 border-2 border-brand-300 border-t-brand-500 rounded-full animate-spin" /></div>

  return (
    <>
      <TopBar title="Setup" subtitle="Configure your coaching centre and WhatsApp bot" />

      {/* Tab nav */}
      <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-xl p-1 mb-6 shadow-card w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all',
              activeTab === id
                ? 'bg-brand-500 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-50'
            )}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* ── WhatsApp tab ──────────────────────────────────────────────────── */}
      {activeTab === 'whatsapp' && tenant && (
        <div className="max-w-xl">
          <WhatsAppConnect tenant={tenant} onUpdate={async () => { await refetch() }} />
        </div>
      )}

      {/* ── Centre info tab ───────────────────────────────────────────────── */}
      {activeTab === 'centre' && (
        <div className="max-w-xl">
          <Card>
            <h3 className="font-semibold text-gray-900 mb-5">Coaching Centre Details</h3>
            <div className="flex flex-col gap-4">
              <Input label="Centre Name" value={config.centre_name || ''} onChange={e => setConfig(c => ({ ...c, centre_name: e.target.value }))} placeholder="e.g. Apex Coaching Centre" />
              <Input label="Tagline" value={config.tagline || ''} onChange={e => setConfig(c => ({ ...c, tagline: e.target.value }))} placeholder="e.g. Your path to IIT starts here" />
              <Textarea label="Address" value={config.address || ''} onChange={e => setConfig(c => ({ ...c, address: e.target.value }))} rows={2} placeholder="Full address" />
              <div className="grid grid-cols-2 gap-4">
                <Input label="Display Phone" value={config.phone_display || ''} onChange={e => setConfig(c => ({ ...c, phone_display: e.target.value }))} placeholder="+91 98765 43210" />
                <Input label="Website" value={config.website || ''} onChange={e => setConfig(c => ({ ...c, website: e.target.value }))} placeholder="https://yoursite.com" />
              </div>
              <Textarea label="Greeting Message" value={config.greeting_message || ''} onChange={e => setConfig(c => ({ ...c, greeting_message: e.target.value }))} rows={4} hint="Sent when someone messages you for the first time. Use {centre_name} as a placeholder." />
              <Textarea label="Demo Class Info" value={config.demo_class_info || ''} onChange={e => setConfig(c => ({ ...c, demo_class_info: e.target.value }))} rows={3} hint="What the bot says when asked about demo classes." />
            </div>
            <div className="mt-5 flex justify-end">
              <Button onClick={handleSave} loading={saving}><Save size={15} /> Save Centre Info</Button>
            </div>
          </Card>
        </div>
      )}

      {/* ── Courses tab ───────────────────────────────────────────────────── */}
      {activeTab === 'courses' && (
        <div className="max-w-2xl">
          <Card>
            <h3 className="font-semibold text-gray-900 mb-1">Courses & Batch Timings</h3>
            <p className="text-sm text-gray-500 mb-5">The AI uses this information to answer fee and timing questions accurately.</p>

            <h4 className="text-sm font-semibold text-gray-700 mb-3">Courses</h4>
            <CourseEditor
              courses={(config.courses || []) as CourseItem[]}
              onChange={courses => setConfig(c => ({ ...c, courses }))}
            />

            <div className="mt-6 mb-3 border-t border-gray-100 pt-5">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Batch Timings</h4>
              <div className="flex flex-col gap-3">
                {(config.batch_timings || []).map((batch, i) => (
                  <div key={i} className="p-4 border border-gray-100 rounded-xl bg-surface-50 grid grid-cols-2 gap-3 relative group">
                    <button onClick={() => removeBatch(i)} className="absolute top-2 right-2 p-1 opacity-0 group-hover:opacity-100 hover:text-red-500 text-gray-400 rounded transition-all text-xs">✕</button>
                    <Input label="Batch Name" value={batch.name} onChange={e => updateBatch(i, 'name', e.target.value)} placeholder="Morning Batch" />
                    <Input label="Days" value={batch.days} onChange={e => updateBatch(i, 'days', e.target.value)} placeholder="Mon–Fri" />
                    <Input label="Time" value={batch.time} onChange={e => updateBatch(i, 'time', e.target.value)} placeholder="6:00 AM – 8:00 AM" />
                    <Input label="Seats Available" type="number" value={batch.seats_available?.toString() || ''} onChange={e => updateBatch(i, 'seats_available', parseInt(e.target.value))} placeholder="20" />
                  </div>
                ))}
                <Button variant="secondary" size="sm" onClick={addBatch} className="self-start">+ Add Batch</Button>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <Button onClick={handleSave} loading={saving}><Save size={15} /> Save Courses</Button>
            </div>
          </Card>
        </div>
      )}

      {/* ── FAQs tab ──────────────────────────────────────────────────────── */}
      {activeTab === 'faqs' && (
        <div className="max-w-2xl">
          <Card>
            <h3 className="font-semibold text-gray-900 mb-1">Custom FAQs</h3>
            <p className="text-sm text-gray-500 mb-5">Add common questions and answers. The AI will use these when students ask.</p>
            <div className="flex flex-col gap-3">
              {(config.custom_faqs || []).map((faq, i) => (
                <div key={i} className="p-4 border border-gray-100 rounded-xl bg-surface-50 flex flex-col gap-3 relative group">
                  <button onClick={() => setConfig(c => ({ ...c, custom_faqs: (c.custom_faqs || []).filter((_, idx) => idx !== i) }))} className="absolute top-2 right-2 p-1 opacity-0 group-hover:opacity-100 hover:text-red-500 text-gray-400 rounded transition-all text-xs">✕</button>
                  <Input label="Question" value={faq.question} onChange={e => updateFaq(i, 'question', e.target.value)} placeholder="Do you provide study material?" />
                  <Textarea label="Answer" value={faq.answer} onChange={e => updateFaq(i, 'answer', e.target.value)} rows={2} placeholder="Yes, we provide comprehensive study material included in the fee." />
                </div>
              ))}
              <Button variant="secondary" size="sm" onClick={() => setConfig(c => ({ ...c, custom_faqs: [...(c.custom_faqs || []), { question: '', answer: '' }] }))} className="self-start">+ Add FAQ</Button>
            </div>
            <div className="mt-5 flex justify-end">
              <Button onClick={handleSave} loading={saving}><Save size={15} /> Save FAQs</Button>
            </div>
          </Card>
        </div>
      )}

      {/* ── Bot messages tab ──────────────────────────────────────────────── */}
      {activeTab === 'bot' && (
        <div className="max-w-2xl">
          <Card>
            <h3 className="font-semibold text-gray-900 mb-1">Follow-up Message Templates</h3>
            <p className="text-sm text-gray-500 mb-5">
              These messages are sent automatically if a lead doesn't reply. Use <code className="bg-gray-100 px-1 rounded text-xs">{'{name}'}</code> and <code className="bg-gray-100 px-1 rounded text-xs">{'{centre_name}'}</code> as placeholders.
            </p>
            <div className="flex flex-col gap-5">
              {[
                { key: 'follow_up_day1', label: 'Day 1 Follow-up', hint: 'Sent 24 hours after the first message' },
                { key: 'follow_up_day3', label: 'Day 3 Follow-up', hint: 'Sent 3 days after the first message' },
                { key: 'follow_up_day7', label: 'Day 7 Follow-up', hint: 'Final reminder, 7 days after the first message' },
              ].map(({ key, label, hint }) => (
                <Textarea
                  key={key}
                  label={label}
                  hint={hint}
                  value={(config as any)[key] || ''}
                  onChange={e => setConfig(c => ({ ...c, [key]: e.target.value }))}
                  rows={4}
                />
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <Button onClick={handleSave} loading={saving}><Save size={15} /> Save Templates</Button>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}
