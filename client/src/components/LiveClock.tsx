import React, { useState, useEffect } from 'react'

interface LiveClockProps {
  showDate?: boolean
  showSeconds?: boolean
  className?: string
}

const LiveClock: React.FC<LiveClockProps> = ({ 
  showDate = true, 
  showSeconds = true, 
  className = '' 
}) => {
  const [clockTime, setClockTime] = useState<string>('')
  const [clockDate, setClockDate] = useState<string>('')

  useEffect(() => {
    // Update time every second
    const updateTime = () => {
      const now = new Date()
      
      // IST format for India
      setClockTime(now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: showSeconds ? '2-digit' : undefined
      }))
      
      setClockDate(now.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }))
    }

    // Initial update
    updateTime()
    
    // Update every second
    const interval = setInterval(updateTime, 1000)
    
    return () => clearInterval(interval)
  }, [showSeconds])

  return (
    <div className={`flex flex-col items-start ${className}`}>
      <span className="text-2xl font-bold text-cyan-accent font-mono tracking-wider">
        {clockTime}
      </span>
      {showDate && (
        <span className="text-xs text-gray-400 mt-1 font-medium">
          {clockDate}
        </span>
      )}
    </div>
  )
}

export default LiveClock
