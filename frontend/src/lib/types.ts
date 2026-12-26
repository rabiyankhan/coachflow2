// ── Auth ──────────────────────────────────────────────────────────────────────
export interface TenantProfile {
  id: string
  email: string
  owner_name: string
  subscription_status: 'trial' | 'active' | 'past_due' | 'cancelled' | 'expired'
  trial_ends_at: string | null
  whatsapp_number: string | null
  meta_connected: boolean
}

// ── Config ────────────────────────────────────────────────────────────────────
export interface CourseItem {
  name: string
  fee_monthly?: string
  fee_annual?: string
  duration?: string
  description?: string
}

export interface BatchTimingItem {
  name: string
  days: string
  time: string
  seats_available?: number
}

export interface FaqItem {
  question: string
  answer: string
}

export interface TenantConfig {
  centre_name: string
  tagline: string
  address: string
  phone_display: string
  website: string
  courses: CourseItem[]
  batch_timings: BatchTimingItem[]
  custom_faqs: FaqItem[]
  greeting_message: string
  demo_class_info: string
  follow_up_day1: string
  follow_up_day3: string
  follow_up_day7: string
  updated_at: string | null
}

// ── Leads ─────────────────────────────────────────────────────────────────────
export type LeadStatus = 'new' | 'follow_up' | 'demo_scheduled' | 'enrolled' | 'cold'

export interface Lead {
  id: string
  name: string | null
  phone: string
  course_interest: string | null
  status: LeadStatus
  notes: string
  last_message_at: string | null
  created_at: string
}

export interface Message {
  id: string
  direction: 'inbound' | 'outbound'
  content: string
  created_at: string
}

// ── Reports ───────────────────────────────────────────────────────────────────
export interface DashboardStats {
  total_leads: number
  leads_today: number
  leads_this_week: number
  active_follow_ups: number
  enrolled_total: number
}

export interface WeeklyReport {
  week_start: string
  week_end: string
  total_leads: number
  new_leads: number
  follow_ups_sent: number
  demos_scheduled: number
  enrolled: number
  status_breakdown: Record<string, number>
}

// ── Billing ───────────────────────────────────────────────────────────────────
export interface BillingStatus {
  subscription_status: string
  trial_ends_at: string | null
  subscription_activated_at: string | null
  razorpay_subscription_id: string | null
}

export interface CreateSubscriptionResponse {
  subscription_id: string
  razorpay_key_id: string
  plan_id: string
}
