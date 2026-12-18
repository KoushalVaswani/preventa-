
import React from 'react'

interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: React.ReactNode
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  color?: 'blue' | 'cyan' | 'green' | 'orange' | 'red' | 'white'
  className?: string
}

const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  trendValue,
  color = 'white',
  className = '',
}) => {
  const colorClasses = {
    blue: 'text-blue-700',
    cyan: 'text-cyan-700',
    green: 'text-emerald-700',
    orange: 'text-orange-700',
    red: 'text-red-700',
    white: 'text-[#087F83]',
  }

  const backgroundClasses = {
    blue: 'bg-blue-50',
    cyan: 'bg-cyan-50',
    green: 'bg-emerald-50',
    orange: 'bg-orange-50',
    red: 'bg-red-50',
    white: 'bg-[#F0F8F7]',
  }

  const trendColor =
    trend === 'up'
      ? 'text-red-600'
      : trend === 'down'
        ? 'text-emerald-700'
        : 'text-[#718691]'

  return (
    <article className={`min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#647B89]">
            {title}
          </p>

          <h3 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-[#19343B]">
            {value}
          </h3>

          {subtitle && (
            <p className="mt-1 text-xs text-[#718691]">
              {subtitle}
            </p>
          )}
        </div>

        {icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${backgroundClasses[color]} ${colorClasses[color]}`}>
            {icon}
          </div>
        )}
      </div>

      {trend && (
        <div className={`mt-4 flex flex-wrap items-center gap-1 text-xs font-semibold ${trendColor}`}>
          <span>
            {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
          </span>

          <span>{trendValue || 'No comparison available'}</span>

          <span className="ml-1 font-normal text-[#82969A]">
            vs last hour
          </span>
        </div>
      )}
    </article>
  )
}

export default KpiCard
