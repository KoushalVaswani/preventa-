import React from 'react'
import { motion } from 'framer-motion'

interface AnimatedKpiCardProps {
  title: string
  value: number | string
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  color: 'red' | 'orange' | 'green' | 'blue' | 'cyan' | 'ice' | 'purple'
  icon: React.ReactNode
  delay?: number
  animateValue?: boolean
}

const trendColors = {
  red: 'text-red-400',
  orange: 'text-orange-400',
  green: 'text-green-400',
  blue: 'text-blue-400',
  cyan: 'text-cyan-accent',
  ice: 'text-ice-400',
  purple: 'text-purple-400',
}

const AnimatedKpiCard: React.FC<AnimatedKpiCardProps> = ({
  title,
  value,
  trend = 'neutral',
  trendValue = '0',
  color = 'cyan',
  icon,
  delay = 0,
  animateValue = true,
}) => {
  const colorClasses = {
    red: 'bg-red-900/20 border-red-900/30 hover:border-red-500/50',
    orange: 'bg-orange-900/20 border-orange-900/30 hover:border-orange-500/50',
    green: 'bg-green-900/20 border-green-900/30 hover:border-green-500/50',
    blue: 'bg-blue-900/20 border-blue-900/30 hover:border-blue-500/50',
    cyan: 'bg-cyan-900/20 border-cyan-900/30 hover:border-cyan-accent/50',
    ice: 'bg-ice-900/20 border-ice-900/30 hover:border-ice-500/50',
    purple: 'bg-purple-900/20 border-purple-900/30 hover:border-purple-500/50',
  }

  const trendColor = trendColors[color]

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={`bg-navy-light/50 backdrop-blur-md rounded-lg p-5 border border-navy-medium/50 hover:border-${color}-accent/30 transition-colors duration-200`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm font-medium">{title}</p>
          {animateValue ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: delay + 0.2, duration: 0.3 }}
              className="text-3xl font-bold text-white mt-2"
            >
              {value}
            </motion.p>
          ) : (
            <p className="text-3xl font-bold text-white mt-2">{value}</p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${color === 'red' ? 'bg-red-900/30' : color === 'green' ? 'bg-green-900/30' : color === 'orange' ? 'bg-orange-900/30' : 'bg-navy-dark/50'} transition-colors duration-200`}>
          {icon}
        </div>
      </div>
      {trend !== 'neutral' && (
        <div className="mt-3 flex items-center space-x-2">
          <span className={`text-xs font-semibold ${trendColor}`}>
            {trend === 'up' ? '↑' : '↓'} {trendValue}
          </span>
          <span className="text-xs text-gray-500">from last period</span>
        </div>
      )}
    </motion.div>
  )
}

export default AnimatedKpiCard
