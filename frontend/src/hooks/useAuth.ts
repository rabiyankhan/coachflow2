'use client'
import { useState, useEffect, useCallback } from 'react'
import Cookies from 'js-cookie'
import { authApi } from '@/lib/api'
import type { TenantProfile } from '@/lib/types'

export function useAuth() {
  const [tenant, setTenant] = useState<TenantProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchMe = useCallback(async () => {
    const token = Cookies.get('cf_token')
    if (!token) { setLoading(false); return }
    try {
      const { data } = await authApi.me()
      setTenant(data)
    } catch {
      Cookies.remove('cf_token')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchMe() }, [fetchMe])

  const logout = () => {
    Cookies.remove('cf_token')
    setTenant(null)
    window.location.href = '/login'
  }

  return { tenant, loading, logout, refetch: fetchMe }
}
