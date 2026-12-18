import React from 'react'
import { motion } from 'framer-motion'

interface AnimatedRiskBadgeProps {
  score: number
  size?: 'sm' | 'md' | 'lg'
  animate?: boolean
}

const AnimatedRiskBadge: React.FC<AnimatedRiskBadgeProps> = ({ 
  score, 
  size = 'md', 
  animate = true 
}) => {
  const getRiskColor = (score: number) => {
    if (score >= 76) return 'text-red-400 border-red-500/30 bg-red-900/20'
    if (score >= 51) return 'text-orange-400 border-orange-500/30 bg-orange-900/20'
    if (score >= 26) return 'text-yellow-400 border-yellow-500/30 bg-yellow-900/20'
    return 'text-green-400 border-green-500/30 bg-green-900/20'
  }

  const getRiskLabel = (score: number) => {
    if (score >= 76) return 'CRITICAL'
    if (score >= 51) return 'HIGH'
    if (score >= 26) return 'MODERATE'
    return 'LOW'
  }

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-1.5 text-base',
  }

  const badgeClasses = getRiskColor(score)

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={animate ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={`px-3 py-1 rounded-full text-xs font-semibold border ${badgeClasses}`}
    >
      {getRiskLabel(score)}
    </motion.span>
  )
}

export default AnimatedRiskBadge
