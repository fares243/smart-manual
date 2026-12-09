/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'selector', // We use [data-theme="dark"] on <html>
  theme: {
    extend: {
      colors: {
        // Semantic colors mapped to CSS variables
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        line: 'var(--line)',
        brand: 'var(--brand)',
        'brand-strong': 'var(--brand-strong)',
        'brand-soft': 'var(--brand-soft)',
        danger: 'var(--danger)',
        warn: 'var(--warn)',
        info: 'var(--info)',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        // SPEC §2 typography scale
        'heading-1': ['clamp(30px, 4vw, 40px)', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        'heading-2': ['clamp(22px, 3vw, 26px)', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '700' }],
        'heading-3': ['1.125rem', { lineHeight: '1.3', fontWeight: '700' }],
        'body-lg': ['1rem', { lineHeight: '1.75' }],
        'body': ['0.9375rem', { lineHeight: '1.65' }],
        'body-sm': ['0.875rem', { lineHeight: '1.6' }],
        'caption': ['0.8125rem', { lineHeight: '1.5' }],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        input: 'var(--radius-input)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        card: 'var(--shadow-card)',
        hover: 'var(--shadow-hover)',
      },
      transitionDuration: {
        'fast': '150ms',
        'normal': '200ms',
        'slow': '300ms',
      },
      transitionTimingFunction: {
        'ease-out': 'ease-out',
        'ease-in-out': 'ease-in-out',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        'fade-up': 'fade-up 400ms ease-out forwards',
        shimmer: 'shimmer 1.5s ease-in-out infinite',
        float: 'float 3s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
      },
      backgroundImage: {
        'shimmer-gradient': 'linear-gradient(90deg, var(--surface-2) 25%, var(--brand-soft) 50%, var(--surface-2) 75%)',
        'brand-gradient': 'linear-gradient(135deg, var(--brand) 0%, var(--brand-strong) 100%)',
        'mesh-gradient': 'radial-gradient(ellipse at center, var(--brand-soft) 0%, transparent 70%)',
      },
      backgroundSize: {
        '200%': '200% 100%',
      },
      screens: {
        'mobile': '480px',
        'tablet': '768px',
        'desktop': '1024px',
        'wide': '1280px',
      },
      maxWidth: {
        'container': '1240px',
        'prose': '72ch',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
      },
      zIndex: {
        'drawer': '40',
        'modal': '50',
        'toast': '60',
        'tooltip': '70',
      },
    },
  },
  plugins: [],
}