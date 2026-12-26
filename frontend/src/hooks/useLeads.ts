'use client'
import { useState, useEffect, useCallback } from 'react'
import { leadsApi } from '@/lib/api'
import type { Lead } from '@/lib/types'
import toast from 'react-hot-toast'

interface UseLeadsOptions {
  status?: string
  search?: string
  limit?: number
  autoFetch?: boolean
}

export function useLeads(options: UseLeadsOptions = {}) {
  const { status, search, limit = 100, autoFetch = true } = options
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(autoFetch)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await leadsApi.list({
        status: status || undefined,
        search: search || undefined,
        limit,
      })
      setLeads(data)
    } catch (e: any) {
      const msg = e.response?.data?.detail || 'Failed to load leads'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [status, search, limit])

  useEffect(() => {
    if (!autoFetch) return
    const t = setTimeout(fetch, search ? 300 : 0)
    return () => clearTimeout(t)
  }, [fetch, autoFetch, search])

  const updateLead = useCallback(async (id: string, updates: Partial<Lead>) => {
    // Optimistic update
    setLeads(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l))
    try {
      const { data } = await leadsApi.update(id, updates)
      setLeads(prev => prev.map(l => l.id === id ? data : l))
      return data
    } catch (e: any) {
      // Rollback
      await fetch()
      toast.error(e.response?.data?.detail || 'Update failed')
      throw e
    }
  }, [fetch])

  const deleteLead = useCallback(async (id: string) => {
    setLeads(prev => prev.filter(l => l.id !== id))
    try {
      await leadsApi.delete(id)
      toast.success('Lead deleted')
    } catch {
      await fetch()
      toast.error('Delete failed')
    }
  }, [fetch])

  return { leads, loading, error, refetch: fetch, updateLead, deleteLead }
}
