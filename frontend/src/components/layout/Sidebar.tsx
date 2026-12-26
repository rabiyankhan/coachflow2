'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Settings, CreditCard,
  Zap, LogOut, MessageSquare, BarChart3,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TenantProfile } from '@/lib/types'

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/leads',     label: 'Leads',     icon: Users },
  { href: '/reports',   label: 'Reports',   icon: BarChart3 },
  { href: '/setup',     label: 'Setup',     icon: Settings },
  { href: '/billing',   label: 'Billing',   icon: CreditCard },
]

interface SidebarProps {
  tenant: TenantProfile | null
  onLogout: () => void
}

export function Sidebar({ tenant, onLogout }: SidebarProps) {
  const path = usePathname()

  return (
    <aside className="w-60 shrink-0 bg-white border-r border-gray-100 flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center shadow-sm">
            <MessageSquare size={16} className="text-white" />
          </div>
          <span className="font-bold text-gray-900 text-lg tracking-tight">CoachFlow</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                active
                  ? 'bg-brand-50 text-brand-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <Icon size={17} className={active ? 'text-brand-500' : 'text-gray-400'} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Subscription status */}
      {tenant && (
        <div className="mx-3 mb-3 p-3 rounded-xl bg-surface-50 border border-gray-100">
          <div className="flex items-center gap-2 mb-1">
            <Zap size={13} className={tenant.subscription_status === 'active' ? 'text-green-500' : 'text-amber-500'} />
            <span className="text-xs font-semibold text-gray-600 capitalize">
              {tenant.subscription_status === 'trial' ? 'Free Trial' : tenant.subscription_status}
            </span>
          </div>
          {tenant.subscription_status === 'trial' && tenant.trial_ends_at && (
            <p className="text-xs text-gray-400">
              Expires {new Date(tenant.trial_ends_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </p>
          )}
          {tenant.meta_connected ? (
            <p className="text-xs text-green-600 mt-1">● WhatsApp connected</p>
          ) : (
            <p className="text-xs text-amber-600 mt-1">○ WhatsApp not connected</p>
          )}
        </div>
      )}

      {/* User + Logout */}
      <div className="px-3 pb-4 border-t border-gray-100 pt-3">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-600">
            {tenant?.owner_name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 truncate">{tenant?.owner_name}</p>
            <p className="text-xs text-gray-400 truncate">{tenant?.email}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="mt-2 w-full flex items-center gap-2 px-3 py-1.5 text-sm text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut size={15} /> Log out
        </button>
      </div>
    </aside>
  )
}
