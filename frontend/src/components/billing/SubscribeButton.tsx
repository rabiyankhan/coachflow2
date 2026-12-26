'use client'
import { useState } from 'react'
import { CreditCard } from 'lucide-react'
import { billingApi } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import toast from 'react-hot-toast'

declare global {
  interface Window { Razorpay: any }
}

interface SubscribeButtonProps {
  onSuccess?: () => void
}

export function SubscribeButton({ onSuccess }: SubscribeButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleSubscribe() {
    setLoading(true)
    try {
      const { data } = await billingApi.subscribe()

      // Load Razorpay checkout script dynamically
      await new Promise<void>((res, rej) => {
        if (window.Razorpay) return res()
        const s = document.createElement('script')
        s.src = 'https://checkout.razorpay.com/v1/checkout.js'
        s.onload = () => res()
        s.onerror = () => rej(new Error('Failed to load Razorpay'))
        document.head.appendChild(s)
      })

      const rzp = new window.Razorpay({
        key: data.razorpay_key_id,
        subscription_id: data.subscription_id,
        name: 'CoachFlow',
        description: 'Pro Plan — ₹1,000/month',
        image: '/logo.png',
        handler: () => {
          toast.success('Payment successful! Your subscription is now active.')
          onSuccess?.()
        },
        prefill: {},
        theme: { color: '#e8450a' },
        modal: {
          ondismiss: () => {
            toast('Checkout cancelled', { icon: 'ℹ️' })
            setLoading(false)
          },
        },
      })
      rzp.open()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Could not start checkout')
      setLoading(false)
    }
  }

  return (
    <Button onClick={handleSubscribe} loading={loading} size="lg" className="gap-2">
      <CreditCard size={18} /> Subscribe for ₹1,000/month
    </Button>
  )
}
