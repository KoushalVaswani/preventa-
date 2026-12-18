import React from 'react'
import { motion } from 'framer-motion'

interface AnimatedCardProps {
  children: React.ReactNode
  className?: string
  delay?: number
  whileHover?: Record<string, unknown>
}

const cardVariants = {
  initial: {
    opacity: 0,
    y: 10,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: 'easeOut',
    },
  },
}

const AnimatedCard: React.FC<AnimatedCardProps> = ({ 
  children, 
  className = '', 
  delay = 0,
  whileHover = { y: -2, transition: { duration: 0.2 } }
}) => {
  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={cardVariants}
      transition={{ delay, duration: 0.3 }}
      whileHover={whileHover}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export default AnimatedCard
