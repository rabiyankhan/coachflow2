'use client'
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import Cookies from 'js-cookie'
import { authApi } from '@/lib/api'
import type { TenantProfile } from '@/lib/types'

interface AuthContextValue {
  tenant: TenantProfile | null
  loading: boolean
  logout: () => void
  refetch: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  tenant: null,
  loading: true,
  logout: () => {},
  refetch: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tenant, setTenant] = useState<TenantProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    const token = Cookies.get('cf_token')
    if (!token) { setTenant(null); setLoading(false); return }
    try {
      const { data } = await authApi.me()
      setTenant(data)
    } catch {
      Cookies.remove('cf_token')
      setTenant(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refetch() }, [refetch])

  const logout = () => {
    Cookies.remove('cf_token')
    setTenant(null)
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ tenant, loading, logout, refetch }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuthContext = () => useContext(AuthContext)
