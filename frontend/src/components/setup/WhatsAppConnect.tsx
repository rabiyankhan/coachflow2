'use client'
import { useState } from 'react'
import { CheckCircle, Wifi, WifiOff, ExternalLink, AlertCircle } from 'lucide-react'
import { setupApi } from '@/lib/api'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { TenantProfile } from '@/lib/types'
import toast from 'react-hot-toast'

interface WhatsAppConnectProps {
  tenant: TenantProfile
  onUpdate: (t: TenantProfile) => void
}

export function WhatsAppConnect({ tenant, onUpdate }: WhatsAppConnectProps) {
  const [accessToken, setAccessToken] = useState('')
  const [phoneNumberId, setPhoneNumberId] = useState('')
  const [wabaId, setWabaId] = useState('')
  const [loading, setLoading] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  async function handleConnect() {
    if (!accessToken.trim() || !phoneNumberId.trim() || !wabaId.trim()) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    try {
      const { data } = await setupApi.connectWhatsapp({
        access_token: accessToken.trim(),
        phone_number_id: phoneNumberId.trim(),
        waba_id: wabaId.trim(),
      })
      onUpdate(data)
      toast.success('WhatsApp connected!')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  async function handleDisconnect() {
    setDisconnecting(true)
    try {
      const { data } = await setupApi.disconnectWhatsapp()
      onUpdate(data)
      toast.success('WhatsApp disconnected')
    } catch {
      toast.error('Failed to disconnect')
    } finally {
      setDisconnecting(false)
    }
  }

  if (tenant.meta_connected) {
    return (
      <Card>
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-green-50 rounded-xl mt-0.5">
              <CheckCircle size={18} className="text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">WhatsApp Connected</h3>
              <p className="text-sm text-gray-500 mt-0.5">
                Number: <span className="font-mono">{tenant.whatsapp_number}</span>
              </p>
              <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                <Wifi size={11} /> Receiving messages & sending AI replies
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" loading={disconnecting} onClick={handleDisconnect}>
            Disconnect
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <div className="flex items-start gap-3 mb-5">
        <div className="p-2 bg-amber-50 rounded-xl mt-0.5">
          <WifiOff size={18} className="text-amber-600" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">Connect WhatsApp</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Connect your WhatsApp Business Account through Meta Cloud API to receive and reply to leads.
          </p>
        </div>
      </div>

      <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg mb-5 flex gap-2">
        <AlertCircle size={15} className="text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-blue-700">
          <strong>Before connecting:</strong> Create a Meta app with WhatsApp configured, set its webhook callback to
          {' '}<code>{process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/webhook</code>, and configure a webhook verify token and app secret in the backend.
          {' '}
          <a href="https://developers.facebook.com/apps/" target="_blank" rel="noreferrer" className="underline inline-flex items-center gap-0.5">
            Meta for Developers <ExternalLink size={10} />
          </a>
          <p className="mt-2">
            Add the <code>messages</code> webhook field. Scheduled follow-ups require the approved
            <code> coachflow_followup</code> template in each connected WhatsApp account.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Input
          label="Meta access token"
          value={accessToken}
          onChange={e => setAccessToken(e.target.value)}
          placeholder="Access token with WhatsApp permissions"
          type="password"
        />
        <Input
          label="Phone Number ID"
          value={phoneNumberId}
          onChange={e => setPhoneNumberId(e.target.value)}
          placeholder="WhatsApp phone_number_id from Meta"
        />
        <Input
          label="WhatsApp Business Account ID"
          value={wabaId}
          onChange={e => setWabaId(e.target.value)}
          placeholder="WhatsApp Business Account ID from Meta"
        />
        <Button onClick={handleConnect} loading={loading}>Connect WhatsApp</Button>
      </div>
    </Card>
  )
}
