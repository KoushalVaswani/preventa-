
import React from 'react'

interface RiskBadgeProps {
  score: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

const getRiskLevel = (score: number) => {
  if (score >= 76) {
    return {
      label: 'Critical',
      background: '#FCE8E8',
      color: '#A71D1D',
      border: '#F3C4C4',
    }
  }

  if (score >= 51) {
    return {
      label: 'High',
      background: '#FFF0E5',
      color: '#A94716',
      border: '#F1D0B9',
    }
  }

  if (score >= 26) {
    return {
      label: 'Moderate',
      background: '#FFF5D9',
      color: '#805700',
      border: '#EBDDAA',
    }
  }

  return {
    label: 'Low',
    background: '#E5F5EC',
    color: '#237A4B',
    border: '#BFE3CD',
  }
}

const RiskBadge: React.FC<RiskBadgeProps> = ({
  score,
  size = 'md',
  showLabel = true,
}) => {
  const safeScore = Math.min(Math.max(Number(score) || 0, 0), 100)
  const risk = getRiskLevel(safeScore)

  const sizeClasses = {
    sm: 'px-2 py-1 text-[10px]',
    md: 'px-3 py-1.5 text-xs',
    lg: 'px-4 py-2 text-sm',
  }

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border font-bold ${sizeClasses[size]}`}
      style={{
        background: risk.background,
        color: risk.color,
        borderColor: risk.border,
      }}
      aria-label={`Risk score ${safeScore}: ${risk.label}`}
    >
      {showLabel && <span>{risk.label}</span>}

      {!showLabel && <span>Risk</span>}

      <span className="font-extrabold">
        {safeScore}
      </span>
    </span>
  )
}

export default RiskBadge
