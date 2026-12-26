'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Cookies from 'js-cookie'
import { MessageSquare, CheckCircle } from 'lucide-react'
import { authApi } from '@/lib/api'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import toast from 'react-hot-toast'

const PERKS = [
  'AI-powered WhatsApp auto-replies',
  'Automatic lead capture & CRM',
  'Day 1, 3 & 7 follow-up sequences',
  '30-day free trial, no credit card needed',
]

export default function RegisterPage() {
  const router = useRouter()
  const [ownerName, setOwnerName] = useState('')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [loading, setLoading]     = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setLoading(true)
    try {
      const { data } = await authApi.register({ email, password, owner_name: ownerName })
      Cookies.set('cf_token', data.access_token, { expires: 1 })
      toast.success('Account created! Welcome to CoachFlow 🎉')
      router.push('/setup')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center">

        {/* Left — value prop */}
        <div className="hidden md:block">
          <div className="flex items-center gap-2.5 mb-8">
            <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center shadow-sm">
              <MessageSquare size={20} className="text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900 tracking-tight">CoachFlow</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 leading-tight mb-3">
            Never miss a lead again
          </h2>
          <p className="text-gray-500 mb-8">
            Your AI assistant answers WhatsApp inquiries instantly, captures every lead, and follows up automatically.
          </p>
          <div className="flex flex-col gap-3">
            {PERKS.map(p => (
              <div key={p} className="flex items-center gap-3">
                <CheckCircle size={18} className="text-green-500 flex-shrink-0" />
                <span className="text-sm text-gray-700">{p}</span>
              </div>
            ))}
          </div>
          <p className="mt-8 text-2xl font-bold text-gray-900">
            ₹1,000<span className="text-base font-normal text-gray-400">/month after trial</span>
          </p>
        </div>

        {/* Right — form */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card-md p-8">
          <h1 className="text-lg font-bold text-gray-900 mb-1">Create your account</h1>
          <p className="text-sm text-gray-500 mb-6">30-day free trial · No credit card needed</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Your Name"
              value={ownerName}
              onChange={e => setOwnerName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              required
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
            />
            <Button type="submit" loading={loading} size="lg" className="mt-1 w-full">
              Start free trial
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already have an account?{' '}
            <Link href="/login" className="text-brand-500 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
