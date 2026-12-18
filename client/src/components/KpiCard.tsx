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
    blue: 'text-blue-400',
    cyan: 'text-cyan-400',
    green: 'text-green-400',
    orange: 'text-orange-400',
    red: 'text-red-400',
    white: 'text-white',
  }

  const bgClasses = {
    blue: 'bg-blue-900/20',
    cyan: 'bg-cyan-900/20',
    green: 'bg-green-900/20',
    orange: 'bg-orange-900/20',
    red: 'bg-red-900/20',
    white: 'bg-white/5',
  }

  return (
    <div className={`backdrop-blur-sm rounded-lg p-6 ${bgClasses[color]} border border-opacity-10 ${colorClasses[color]} ${className}`}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-gray-400 text-sm font-medium uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-bold mt-2">{value}</h3>
          {subtitle && <p className="text-gray-500 text-xs mt-1">{subtitle}</p>}
        </div>
        {icon && <div className={`${colorClasses[color]}`}>{icon}</div>}
      </div>
      {trend && (
        <div className={`mt-4 flex items-center text-sm ${trend === 'up' ? 'text-red-400' : trend === 'down' ? 'text-green-400' : 'text-gray-400'}`}>
          {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
          <span className="ml-1">{trendValue}</span>
          <span className="ml-2 text-gray-500">vs last hour</span>
        </div>
      )}
    </div>
  )
}

export default KpiCard
