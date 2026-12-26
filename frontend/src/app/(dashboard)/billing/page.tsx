'use client'
import { useEffect, useState } from 'react'
import { CheckCircle, Shield, Zap, Users, BarChart3, RefreshCw } from 'lucide-react'
import { billingApi } from '@/lib/api'
import { TopBar } from '@/components/layout/TopBar'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { SubscribeButton } from '@/components/billing/SubscribeButton'
import { SUBSCRIPTION_LABELS, SUBSCRIPTION_COLORS, formatDate } from '@/lib/utils'
import type { BillingStatus } from '@/lib/types'
import { useAuth } from '@/hooks/useAuth'

const PLAN_FEATURES = [
  'Unlimited WhatsApp auto-replies via AI',
  'Automatic lead capture & CRM dashboard',
  'Day 1, 3 & 7 automated follow-up sequences',
  'Course, timing & FAQ configuration',
  'Weekly performance reports',
  'Full conversation history',
]

export default function BillingPage() {
  const { tenant, refetch } = useAuth()
  const [billing, setBilling]   = useState<BillingStatus | null>(null)
  const [loading, setLoading]   = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await billingApi.status()
      setBilling(data)
    } catch {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function handleSuccess() {
    await load()
    await refetch()
  }

  const status = billing?.subscription_status || tenant?.subscription_status || 'trial'
  const isActive = status === 'active'

  return (
    <>
      <TopBar title="Billing" subtitle="Manage your CoachFlow subscription" />

      <div className="max-w-2xl">
        {/* Current status */}
        <Card className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Subscription Status</h3>
            <button onClick={load} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
              <RefreshCw size={14} />
            </button>
          </div>

          <div className="flex items-center gap-3 mb-4">
            <Badge className={SUBSCRIPTION_COLORS[status]}>
              {SUBSCRIPTION_LABELS[status] || status}
            </Badge>
            {isActive && <span className="text-xs text-green-600 font-medium">● Active</span>}
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            {billing?.trial_ends_at && status === 'trial' && (
              <div>
                <p className="text-gray-500 text-xs mb-0.5">Trial ends</p>
                <p className="font-medium text-gray-900">{formatDate(billing.trial_ends_at)}</p>
              </div>
            )}
            {billing?.subscription_activated_at && (
              <div>
                <p className="text-gray-500 text-xs mb-0.5">Subscribed since</p>
                <p className="font-medium text-gray-900">{formatDate(billing.subscription_activated_at)}</p>
              </div>
            )}
            {billing?.razorpay_subscription_id && (
              <div>
                <p className="text-gray-500 text-xs mb-0.5">Subscription ID</p>
                <p className="font-mono text-xs text-gray-600">{billing.razorpay_subscription_id}</p>
              </div>
            )}
          </div>
        </Card>

        {/* Plan details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <div className="flex items-start gap-3 mb-5">
              <div className="p-2 bg-brand-50 rounded-xl">
                <Zap size={18} className="text-brand-500" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-lg">CoachFlow Pro</h3>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ₹1,000
                  <span className="text-sm font-normal text-gray-400">/month</span>
                </p>
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 mb-6">
              {PLAN_FEATURES.map(f => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-gray-700">
                  <CheckCircle size={15} className="text-green-500 flex-shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>

            {!isActive ? (
              <SubscribeButton onSuccess={handleSuccess} />
            ) : (
              <div className="flex items-center gap-2 text-sm text-green-700 font-medium">
                <CheckCircle size={16} /> You're on Pro — all features active
              </div>
            )}
          </Card>

          <div className="flex flex-col gap-4">
            <Card>
              <div className="flex items-center gap-3 mb-2">
                <Shield size={16} className="text-blue-500" />
                <h4 className="text-sm font-semibold text-gray-800">Secure payments</h4>
              </div>
              <p className="text-xs text-gray-500">
                Payments processed by Razorpay — India's most trusted payment gateway. Your card details are never stored on our servers.
              </p>
            </Card>

            <Card>
              <div className="flex items-center gap-3 mb-2">
                <Users size={16} className="text-purple-500" />
                <h4 className="text-sm font-semibold text-gray-800">Cancel anytime</h4>
              </div>
              <p className="text-xs text-gray-500">
                No lock-in. Cancel your subscription anytime and you'll retain access until the end of your billing period.
              </p>
            </Card>

            <Card>
              <div className="flex items-center gap-3 mb-2">
                <BarChart3 size={16} className="text-amber-500" />
                <h4 className="text-sm font-semibold text-gray-800">Billing questions?</h4>
              </div>
              <p className="text-xs text-gray-500">
                Email us at <a href="mailto:support@coachflow.in" className="text-brand-500 hover:underline">support@coachflow.in</a> — we respond within 24 hours.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </>
  )
}
