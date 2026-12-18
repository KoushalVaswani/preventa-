// PREVENTA Premium Light Pearl + Teal Design System
// Centralized theme tokens for consistent styling across all components

// =====================================================
// APPLICATION COLORS
// =====================================================

export const colors = {
  // Application backgrounds
  bgApp: '#EDF3F4',
  bgContent: '#F4F8F9',
  bgSecondary: '#E9F0F1',
  bgSidebar: '#FFFFFF',
  bgTopbar: '#FFFFFF',
  
  // Cards & surfaces
  surface: '#FFFFFF',
  surfaceRaised: '#F7FAFA',
  surfaceHover: '#EAF5F4',
  surfaceSelected: '#E3F3F1',
  surfaceInput: '#F7FAFA',
  surfaceModal: '#FFFFFF',
  surfaceDropdown: '#FFFFFF',
  
  // PREVENTA Brand Teal
  brand: {
    primary: '#087F83',
    deep: '#06666B',
    bright: '#13A6A2',
    aqua: '#39C6BE',
    pale: '#DDF3F0',
    mist: '#E9F6F4',
  },
  
  // Typography
  text: {
    primary: '#19343B',
    secondary: '#50676D',
    muted: '#82969A',
    disabled: '#A5B5B7',
    white: '#FFFFFF',
  },
  
  // Borders
  border: {
    DEFAULT: '#DCE7E7',
    strong: '#C7D9D9',
    divider: '#E7EEEE',
    focus: '#087F83',
  },
  
  // Severity colors (for alerts, incidents)
  severity: {
    critical: {
      bg: '#FCE8E8',
      accent: '#C62828',
      border: '#F5A0A0',
    },
    high: {
      bg: '#FFF0E5',
      accent: '#D95D20',
      border: '#F5C49A',
    },
    moderate: {
      bg: '#FFF5D9',
      accent: '#9A6700',
      border: '#F0D97A',
    },
    low: {
      bg: '#E5F5EC',
      accent: '#237A4B',
      border: '#99D9B2',
    },
    unknown: {
      bg: '#EDF1F2',
      accent: '#60777B',
      border: '#C7D9D9',
    },
  },
  
  // Status colors (for road conditions, tasks)
  status: {
    open: '#279B69',
    restricted: '#D99A26',
    blocked: '#E47732',
    closed: '#D74747',
    clearance: '#398BCB',
    unknown: '#82969A',
  },
  
  // Chart colors
  chart: {
    teal: '#087F83',
    aqua: '#13A6A2',
    blue: '#5489D8',
    green: '#279B69',
    amber: '#D99A26',
    orange: '#E47732',
    red: '#D74747',
    purple: '#8B78C6',
  },
} as const;

// =====================================================
// LAYOUT SIZES
// =====================================================

export const layout = {
  sidebarWidth: '245px',
  sidebarCollapsedWidth: '76px',
  topbarHeight: '68px',
  contentPadding: '28px',
  cardBorderRadius: '14px',
  panelBorderRadius: '16px',
  badgeBorderRadius: '6px',
  inputHeight: '40px',
  buttonHeight: '40px',
  buttonSmallHeight: '32px',
  buttonLargeHeight: '48px',
  zIndex: {
    sidebar: 1000,
    topbar: 1001,
    dropdown: 1002,
    modal: 1003,
    tooltip: 1004,
    toast: 1005,
  },
} as const;

// =====================================================
// TYPOGRAPHY
// =====================================================

export const typography = {
  fontFamily: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'].join(', '),
  
  // Font sizes
  fontSize: {
    xs: '12px',
    sm: '13px',
    base: '14px',
    lg: '16px',
    xl: '18px',
    '2xl': '22px',
    '3xl': '32px',
    '4xl': '38px',
  },
  
  // Heading sizes
  heading: {
    page: {
      fontSize: '32px',
      fontWeight: '700',
      lineHeight: '1.2',
    },
    section: {
      fontSize: '20px',
      fontWeight: '600',
      lineHeight: '1.3',
    },
    card: {
      fontSize: '15px',
      fontWeight: '600',
      lineHeight: '1.4',
    },
  },
  
  // Text colors
  text: {
    primary: colors.text.primary,
    secondary: colors.text.secondary,
    muted: colors.text.muted,
    disabled: colors.text.disabled,
  },
} as const;

// =====================================================
// SHADOWS
// =====================================================

export const shadows = {
  card: '0 1px 3px 0 rgba(8,127,131,0.08), 0 1px 2px 0 rgba(0,0,0,0.04)',
  cardHover: '0 4px 12px 0 rgba(8,127,131,0.12), 0 2px 4px 0 rgba(0,0,0,0.06)',
  panel: '0 2px 8px 0 rgba(8,127,131,0.08), 0 1px 3px 0 rgba(0,0,0,0.05)',
  sidebar: '2px 0 8px 0 rgba(0,0,0,0.06)',
  topbar: '0 1px 4px 0 rgba(0,0,0,0.08)',
  dropdown: '0 8px 24px 0 rgba(8,127,131,0.12), 0 2px 8px 0 rgba(0,0,0,0.08)',
  modal: '0 24px 48px 0 rgba(8,127,131,0.16), 0 8px 16px 0 rgba(0,0,0,0.08)',
  button: '0 2px 4px 0 rgba(8,127,131,0.12)',
  buttonHover: '0 4px 8px 0 rgba(8,127,131,0.16)',
} as const;

// =====================================================
// ANIMATION
// =====================================================

export const animation = {
  // Durations (ms)
  durations: {
    micro: 150,    // Button presses, icons
    short: 200,    // Cards, small elements
    medium: 300,   // Panels, modals
    long: 400,     // Page transitions, complex animations
  },
  
  // Easing curves
  easing: {
    smooth: [0.25, 0.1, 0.25, 1],      // Standard ease
    easeOut: [0.25, 0.46, 0.45, 0.94], // Ease out for entries
    easeIn: [0.43, 0.13, 0.23, 0.96],  // Ease in for exits
    spring: [0.175, 0.885, 0.32, 1.275], // Bouncy spring
  },
  
  // Keyframe animations
  keyframes: {
    slideIn: {
      from: { transform: 'translateY(8px)', opacity: '0' },
      to:   { transform: 'translateY(0)',   opacity: '1' },
    },
    fadeIn: {
      from: { opacity: '0' },
      to:   { opacity: '1' },
    },
    scaleIn: {
      from: { transform: 'scale(0.95)', opacity: '0' },
      to:   { transform: 'scale(1)',    opacity: '1' },
    },
    fadeOut: {
      from: { opacity: '1' },
      to:   { opacity: '0' },
    },
  },
  
  // Reduced motion support
  reducedMotion: {
    duration: '0.01ms',
    delay: '0.01ms',
  },
} as const;

// =====================================================
// SPACING SCALE
// =====================================================

export const spacing = {
  xs: '4px',
  sm: '8px',
  base: '12px',
  md: '16px',
  lg: '20px',
  xl: '24px',
  '2xl': '32px',
  '3xl': '40px',
  '4xl': '48px',
  '5xl': '64px',
  '6xl': '80px',
} as const;

// =====================================================
// EXPORTS
// =====================================================

export default {
  colors,
  layout,
  typography,
  shadows,
  animation,
  spacing,
} as const;
