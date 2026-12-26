import { cn } from '@/lib/utils'

interface CardProps {
  children: React.ReactNode
  className?: string
  padding?: boolean
}

export function Card({ children, className, padding = true }: CardProps) {
  return (
    <div className={cn('bg-white rounded-xl border border-gray-100 shadow-card', padding && 'p-6', className)}>
      {children}
    </div>
  )
}

export function StatCard({
  label,
  value,
  icon: Icon,
  delta,
  color = 'brand',
}: {
  label: string
  value: string | number
  icon: React.ElementType
  delta?: string
  color?: 'brand' | 'green' | 'purple' | 'amber'
}) {
  const colors = {
    brand:  { bg: 'bg-brand-50',  icon: 'text-brand-500',  ring: 'ring-brand-100' },
    green:  { bg: 'bg-green-50',  icon: 'text-green-600',  ring: 'ring-green-100' },
    purple: { bg: 'bg-purple-50', icon: 'text-purple-600', ring: 'ring-purple-100' },
    amber:  { bg: 'bg-amber-50',  icon: 'text-amber-600',  ring: 'ring-amber-100' },
  }
  const c = colors[color]

  return (
    <Card className="flex items-start gap-4">
      <div className={cn('p-2.5 rounded-xl ring-1', c.bg, c.ring)}>
        <Icon size={20} className={c.icon} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5 tabular-nums">{value}</p>
        {delta && <p className="text-xs text-gray-400 mt-1">{delta}</p>}
      </div>
    </Card>
  )
}
