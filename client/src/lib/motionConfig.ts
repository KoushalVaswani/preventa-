// Premium Animation Configuration
// Export reusable motion variants and presets

import { Variants } from 'framer-motion'

export const sidebarVariants: Variants = {
  closed: {
    width: 0,
    opacity: 0,
    transition: {
      duration: 0.3,
      ease: 'easeInOut',
    },
  },
  open: {
    width: '280px',
    opacity: 1,
    transition: {
      duration: 0.4,
      ease: 'easeInOut',
    },
  },
}

export const fadeIn: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
}

export const slideIn: Variants = {
  initial: { y: 20, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: { duration: 0.35 } },
  exit: { y: -20, opacity: 0, transition: { duration: 0.25 } },
}

export const scaleIn: Variants = {
  initial: { scale: 0.95, opacity: 0 },
  animate: { scale: 1, opacity: 1, transition: { duration: 0.3 } },
}

export const staggerContainer = (staggerChildren: number = 0.1): Variants => ({
  initial: {},
  animate: {
    transition: {
      staggerChildren,
    },
  },
})

export const staggerItem: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25 } },
}

export const buttonPress: Variants = {
  whileTap: { scale: 0.95, transition: { duration: 0.1 } },
  whileHover: { scale: 1.05, transition: { duration: 0.2 } },
}

export const cardHover: Variants = {
  whileHover: { y: -2, boxShadow: '0 10px 30px rgba(0,0,0,0.3)', transition: { duration: 0.2 } },
}

export const chartTransition: Variants = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: 'easeOut' } },
  exit: { opacity: 0, scale: 0.8, transition: { duration: 0.3 } },
}

// Reduced motion support
export const getReducedMotionConfig = (reducedMotion: boolean) => {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.1 } },
      exit: { opacity: 0, transition: { duration: 0.1 } },
    }
  }
  return fadeIn
}

// Animation durations (ms)
export const ANIMATION_DURATIONS = {
  micro: 150, // Button presses, icons
  short: 200, // Cards, small elements
  medium: 300, // Panels, modals
  long: 400, // Page transitions, complex animations
}

// Easing curves
export const EASING = {
  smooth: [0.25, 0.1, 0.25, 1], // Standard ease
  easeOut: [0.25, 0.46, 0.45, 0.94], // Ease out for entries
  easeIn: [0.43, 0.13, 0.23, 0.96], // Ease in for exits
  spring: [0.175, 0.885, 0.32, 1.275], // Bouncy spring effect
}
