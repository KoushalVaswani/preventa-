import React from 'react'
import { motion } from 'framer-motion'

interface AnimatedMapMarkerProps {
  children: React.ReactNode
  onClick?: () => void
  pulse?: boolean
  delay?: number
  className?: string
}

const AnimatedMapMarker: React.FC<AnimatedMapMarkerProps> = ({
  children,
  onClick,
  pulse = false,
  delay = 0,
  className = '',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.5, ease: 'easeOut' }}
      whileHover={{ scale: 1.2, transition: { duration: 0.2 } }}
      onClick={onClick}
      className={`cursor-pointer ${className}`}
    >
      {children}
      {pulse && (
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-current opacity-50"
          animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
    </motion.div>
  )
}

export default AnimatedMapMarker
