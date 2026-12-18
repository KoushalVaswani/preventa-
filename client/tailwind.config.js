/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Legacy dark theme colors (preserved for any components still using them)
        navy: {
          dark: '#0a192f',
          medium: '#112240',
          light: '#233554',
        },
        // PREVENTA Premium Light Pearl + Teal Design System
        pearl: {
          bg: '#EDF3F4',
          content: '#F4F8F9',
          secondary: '#E9F0F1',
        },
        teal: {
          50:  '#E9F6F4',
          100: '#DDF3F0',
          200: '#B6E6E1',
          300: '#7DD4CD',
          400: '#39C6BE',
          500: '#13A6A2',
          600: '#087F83',
          700: '#06666B',
          800: '#054F53',
          900: '#033C40',
        },
        preventa: {
          primary:   '#087F83',
          deep:      '#06666B',
          bright:    '#13A6A2',
          aqua:      '#39C6BE',
          pale:      '#DDF3F0',
          mist:      '#E9F6F4',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          raised:  '#F7FAFA',
          hover:   '#EAF5F4',
          selected:'#E3F3F1',
          input:   '#F7FAFA',
        },
        border: {
          DEFAULT: '#DCE7E7',
          strong:  '#C7D9D9',
          divider: '#E7EEEE',
        },
        content: {
          primary:   '#19343B',
          secondary: '#50676D',
          muted:     '#82969A',
          disabled:  '#A5B5B7',
        },
        severity: {
          critical: { bg: '#FCE8E8', accent: '#C62828', border: '#F5A0A0' },
          high:     { bg: '#FFF0E5', accent: '#D95D20', border: '#F5C49A' },
          moderate: { bg: '#FFF5D9', accent: '#9A6700', border: '#F0D97A' },
          low:      { bg: '#E5F5EC', accent: '#237A4B', border: '#99D9B2' },
        },
        status: {
          open:     '#279B69',
          restricted:'#D99A26',
          blocked:  '#E47732',
          closed:   '#D74747',
          clearance:'#398BCB',
          unknown:  '#82969A',
        },
        chart: {
          teal:   '#087F83',
          aqua:   '#13A6A2',
          blue:   '#5489D8',
          green:  '#279B69',
          amber:  '#D99A26',
          orange: '#E47732',
          red:    '#D74747',
          purple: '#8B78C6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'page-title':    ['32px', { lineHeight: '1.2', fontWeight: '700' }],
        'section-title': ['20px', { lineHeight: '1.3', fontWeight: '600' }],
        'card-title':    ['15px', { lineHeight: '1.4', fontWeight: '600' }],
        'body':          ['14px', { lineHeight: '1.5' }],
        'meta':          ['12px', { lineHeight: '1.4' }],
      },
      boxShadow: {
        'card':      '0 1px 3px 0 rgba(8,127,131,0.08), 0 1px 2px 0 rgba(0,0,0,0.04)',
        'card-hover':'0 4px 12px 0 rgba(8,127,131,0.12), 0 2px 4px 0 rgba(0,0,0,0.06)',
        'panel':     '0 2px 8px 0 rgba(8,127,131,0.08), 0 1px 3px 0 rgba(0,0,0,0.05)',
        'sidebar':   '2px 0 8px 0 rgba(0,0,0,0.06)',
        'topbar':    '0 1px 4px 0 rgba(0,0,0,0.08)',
        'dropdown':  '0 8px 24px 0 rgba(8,127,131,0.12), 0 2px 8px 0 rgba(0,0,0,0.08)',
      },
      borderRadius: {
        'card':  '14px',
        'panel': '16px',
        'badge': '6px',
      },
      spacing: {
        'sidebar-w':     '245px',
        'sidebar-col-w': '76px',
        'topbar-h':      '68px',
        'content-p':     '28px',
      },
      animation: {
        'pulse-teal': 'pulse-teal 2s cubic-bezier(0.4,0,0.6,1) infinite',
        'slide-in':   'slideIn 0.25s ease-out',
        'fade-in':    'fadeIn 0.2s ease-out',
      },
      keyframes: {
        'pulse-teal': {
          '0%,100%': { opacity: '1' },
          '50%':     { opacity: '0.5' },
        },
        slideIn: {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to:   { transform: 'translateY(0)',   opacity: '1' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
