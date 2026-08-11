/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Forest sage — calm continuity of care
        primary: {
          50: '#f0f7f4',
          100: '#dceee6',
          200: '#bbddd0',
          300: '#8cc4b0',
          400: '#5aa48d',
          500: '#3a8872',
          600: '#2b6d5c',
          700: '#24584c',
          800: '#1f4740',
          900: '#1b3b35',
          950: '#0d211e',
        },
        // Warm apricot for action moments
        accent: {
          50: '#fef6ee',
          100: '#fcead7',
          200: '#f8d2ae',
          300: '#f3b27a',
          400: '#ec8c44',
          500: '#e87028',
          600: '#d9561e',
          700: '#b4411a',
          800: '#90351c',
          900: '#742e1a',
          950: '#3e150b',
        },
        // Soft charcoal
        ink: {
          50: '#f6f7f6',
          100: '#e3e6e3',
          200: '#c6cdc7',
          300: '#a0aba2',
          400: '#7a887c',
          500: '#5f6d61',
          600: '#4b574d',
          700: '#3e4740',
          800: '#343b35',
          900: '#2c322e',
          950: '#161a17',
        },
      },
      fontFamily: {
        sans: ['"Figtree"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: [
          '"Bricolage Grotesque"',
          '"Figtree"',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 0 0 rgb(22 26 23 / 0.04), 0 8px 24px -12px rgb(22 26 23 / 0.12)',
        'card-hover':
          '0 1px 0 0 rgb(22 26 23 / 0.05), 0 16px 36px -14px rgb(22 26 23 / 0.18)',
        soft: '0 20px 50px -24px rgb(13 33 30 / 0.35)',
      },
      backgroundImage: {
        'app-wash':
          'radial-gradient(ellipse 70% 45% at 10% -10%, rgb(58 136 114 / 0.14), transparent 55%), radial-gradient(ellipse 50% 40% at 95% 5%, rgb(232 112 40 / 0.07), transparent 50%), linear-gradient(165deg, #f4f7f5 0%, #e8efeb 48%, #f7f3ee 100%)',
        'brand-field':
          'radial-gradient(ellipse 80% 60% at 20% 20%, rgb(58 136 114 / 0.45), transparent 55%), radial-gradient(ellipse 60% 50% at 85% 70%, rgb(232 112 40 / 0.22), transparent 50%), linear-gradient(145deg, #0d211e 0%, #1f4740 42%, #24584c 100%)',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        threadDraw: {
          from: { strokeDashoffset: '120' },
          to: { strokeDashoffset: '0' },
        },
        drift: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out both',
        'slide-up': 'slideUp 0.45s ease-out both',
        'scale-in': 'scaleIn 0.25s ease-out both',
        'thread-draw': 'threadDraw 1.2s ease-out both',
        drift: 'drift 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
