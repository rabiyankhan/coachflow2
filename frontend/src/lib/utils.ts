import { clsx, type ClassValue } from 'clsx'
import { formatDistanceToNow, format, parseISO } from 'date-fns'
import type { LeadStatus } from './types'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function timeAgo(dateStr: string | null): string {
  if (!dateStr) return '—'
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true })
  } catch {
    return '—'
  }
}

export function formatDate(dateStr: string | null, fmt = 'dd MMM yyyy'): string {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), fmt)
  } catch {
    return '—'
  }
}

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new:            'New',
  follow_up:      'Following Up',
  demo_scheduled: 'Demo Booked',
  enrolled:       'Enrolled',
  cold:           'Cold',
}

export const STATUS_COLORS: Record<LeadStatus, string> = {
  new:            'bg-blue-100 text-blue-700',
  follow_up:      'bg-yellow-100 text-yellow-700',
  demo_scheduled: 'bg-purple-100 text-purple-700',
  enrolled:       'bg-green-100 text-green-700',
  cold:           'bg-gray-100 text-gray-500',
}

export const SUBSCRIPTION_LABELS: Record<string, string> = {
  trial:    'Free Trial',
  active:   'Active',
  past_due: 'Payment Due',
  cancelled:'Cancelled',
  expired:  'Expired',
}

export const SUBSCRIPTION_COLORS: Record<string, string> = {
  trial:    'bg-blue-50 text-blue-700 border-blue-200',
  active:   'bg-green-50 text-green-700 border-green-200',
  past_due: 'bg-amber-50 text-amber-700 border-amber-200',
  cancelled:'bg-red-50 text-red-600 border-red-200',
  expired:  'bg-gray-50 text-gray-600 border-gray-200',
}

export function getInitials(name: string | null): string {
  if (!name) return '?'
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

export function formatPhone(phone: string): string {
  // 919876543210 → +91 98765 43210
  if (phone.startsWith('91') && phone.length === 12) {
    return `+91 ${phone.slice(2, 7)} ${phone.slice(7)}`
  }
  return `+${phone}`
}
