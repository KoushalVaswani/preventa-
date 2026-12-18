import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface AnimatedNotificationProps {
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
  duration?: number
  onClose?: () => void
}

const AnimatedNotification: React.FC<AnimatedNotificationProps> = ({
  message,
  type = 'info',
  duration = 5000,
  onClose,
}) => {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setVisible(false)
        onClose?.()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [duration, onClose])

  const typeStyles = {
    success: 'bg-green-900/80 border-green-700/50 text-green-400',
    error: 'bg-red-900/80 border-red-700/50 text-red-400',
    warning: 'bg-yellow-900/80 border-yellow-700/50 text-yellow-400',
    info: 'bg-cyan-900/80 border-cyan-700/50 text-cyan-400',
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -50, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: -50, transition: { duration: 0.3 } }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className={`fixed top-4 left-1/2 z-50 px-6 py-3 rounded-lg border shadow-xl backdrop-blur-md ${typeStyles[type]}`}
        >
          <div className="flex items-center space-x-3">
            <span className="font-medium">
              {type === 'success' ? '✓' : type === 'error' ? '⚠️' : type === 'warning' ? '⚠️' : 'ℹ️'}
            </span>
            <span className="text-sm">{message}</span>
            <button onClick={() => setVisible(false)} className="ml-2 hover:opacity-75">
              ✕
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default AnimatedNotification
