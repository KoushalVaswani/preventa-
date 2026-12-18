import React from 'react'

interface RiskBadgeProps {
  score: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

const RiskBadge: React.FC<RiskBadgeProps> = ({ score, size = 'md', showLabel = true }) => {
  const getRiskLevel = (s: number) => {
    if (s <= 25) return { label: 'Low', color: 'bg-green-500', text: 'text-green-100' }
    if (s <= 50) return { label: 'Moderate', color: 'bg-yellow-500', text: 'text-yellow-100' }
    if (s <= 75) return { label: 'High', color: 'bg-orange-500', text: 'text-orange-100' }
    return { label: 'Critical', color: 'bg-red-500', text: 'text-red-100' }
  }

  const { label, color, text } = getRiskLevel(score)

  const sizeClasses = {
    sm: 'text-xs py-1 px-2 rounded-full',
    md: 'text-sm py-1.5 px-3 rounded-full',
    lg: 'text-base py-2 px-4 rounded-lg',
  }

  const labelClasses = showLabel ? `font-semibold ${text}` : ''
  const circularStyle = {
    width: size === 'sm' ? '24px' : size === 'md' ? '32px' : '40px',
    height: size === 'sm' ? '24px' : size === 'md' ? '32px' : '40px',
    borderRadius: '50%',
    background: `conic-gradient(${color} ${score}%, #374151 ${score}%)`,
  }

  return (
    <div className={`flex items-center ${sizeClasses[size]}`}>
      {size === 'sm' && (
        <div style={circularStyle} className="mr-2">
          <div className="flex items-center justify-center h-full w-full">
            <span className="text-[10px] font-bold text-white">{score}</span>
          </div>
        </div>
      )}
      <span className={labelClasses}>{showLabel ? label : ''}</span>
      {!showLabel && size !== 'sm' && <span className={`ml-2 font-bold ${text}`}>{score}</span>}
    </div>
  )
}

export default RiskBadge
