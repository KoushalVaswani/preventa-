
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
  animate = true,
}) => {
  const safeScore = Math.min(Math.max(Number(score) || 0, 0), 100)

  const getRiskStyle = (value: number) => {
    if (value >= 76) {
      return {
        label: 'CRITICAL',
        foreground: '#A71D1D',
        background: '#FCE8E8',
        border: '#F3C4C4',
      }
    }

    if (value >= 51) {
      return {
        label: 'HIGH',
        foreground: '#A94716',
        background: '#FFF0E5',
        border: '#F1D0B9',
      }
    }

    if (value >= 26) {
      return {
        label: 'MODERATE',
        foreground: '#805700',
        background: '#FFF5D9',
        border: '#EBDDAA',
      }
    }

    return {
      label: 'LOW',
      foreground: '#237A4B',
      background: '#E5F5EC',
      border: '#BFE3CD',
    }
  }

  const sizes = {
    sm: 'px-2 py-1 text-[10px]',
    md: 'px-3 py-1.5 text-xs',
    lg: 'px-4 py-2 text-sm',
  }

  const style = getRiskStyle(safeScore)

  return (
    <motion.span
      initial={animate ? { opacity: 0, scale: 0.94 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={`inline-flex items-center rounded-full border font-bold tracking-wide ${sizes[size]}`}
      style={{
        color: style.foreground,
        backgroundColor: style.background,
        borderColor: style.border,
      }}
      aria-label={`${style.label} risk score ${safeScore}`}
    >
      {style.label}
    </motion.span>
  )
}

export default AnimatedRiskBadge
