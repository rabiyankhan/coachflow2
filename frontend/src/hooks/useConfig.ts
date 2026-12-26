'use client'
import { useState, useEffect, useCallback } from 'react'
import { setupApi } from '@/lib/api'
import type { TenantConfig } from '@/lib/types'
import toast from 'react-hot-toast'

export function useConfig() {
  const [config, setConfig] = useState<TenantConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const fetch = useCallback(async () => {
    try {
      const { data } = await setupApi.getConfig()
      setConfig(data)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const save = useCallback(async (updates: Partial<TenantConfig>) => {
    setSaving(true)
    try {
      const { data } = await setupApi.updateConfig(updates)
      setConfig(data)
      toast.success('Settings saved!')
      return data
    } catch {
      toast.error('Failed to save settings')
      throw new Error('save failed')
    } finally {
      setSaving(false)
    }
  }, [])

  return { config, loading, saving, save, refetch: fetch }
}
