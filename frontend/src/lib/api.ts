import axios from 'axios'
import Cookies from 'js-cookie'
import type {
  TenantProfile, TenantConfig, Lead, Message,
  DashboardStats, WeeklyReport, BillingStatus,
  CreateSubscriptionResponse,
} from './types'

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const api = axios.create({ baseURL: BASE })

// Attach JWT from cookie on every request
api.interceptors.request.use((config) => {
  const token = Cookies.get('cf_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redirect to login on 401
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      Cookies.remove('cf_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; password: string; owner_name: string }) =>
    api.post<{ access_token: string }>('/api/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post<{ access_token: string }>('/api/auth/login', data),

  me: () => api.get<TenantProfile>('/api/auth/me'),
}

// ── Setup ─────────────────────────────────────────────────────────────────────
export const setupApi = {
  getConfig: () => api.get<TenantConfig>('/api/setup/config'),

  updateConfig: (data: Partial<TenantConfig>) =>
    api.put<TenantConfig>('/api/setup/config', data),

  connectWhatsapp: (data: {
    access_token: string
    phone_number_id: string
    waba_id: string
  }) =>
    api.post<TenantProfile>('/api/setup/connect-whatsapp', data),

  disconnectWhatsapp: () =>
    api.delete<TenantProfile>('/api/setup/disconnect-whatsapp'),
}

// ── Leads ─────────────────────────────────────────────────────────────────────
export const leadsApi = {
  list: (params?: { status?: string; search?: string; limit?: number; offset?: number }) =>
    api.get<Lead[]>('/api/leads', { params }),

  get: (id: string) => api.get<Lead>(`/api/leads/${id}`),

  update: (id: string, data: Partial<Lead>) =>
    api.patch<Lead>(`/api/leads/${id}`, data),

  delete: (id: string) => api.delete(`/api/leads/${id}`),

  messages: (id: string) => api.get<Message[]>(`/api/leads/${id}/messages`),
}

// ── Reports ───────────────────────────────────────────────────────────────────
export const reportsApi = {
  stats: () => api.get<DashboardStats>('/api/reports/dashboard-stats'),
  weekly: () => api.get<WeeklyReport>('/api/reports/weekly'),
}

// ── Billing ───────────────────────────────────────────────────────────────────
export const billingApi = {
  status: () => api.get<BillingStatus>('/api/billing/status'),
  subscribe: () => api.post<CreateSubscriptionResponse>('/api/billing/subscribe'),
}
