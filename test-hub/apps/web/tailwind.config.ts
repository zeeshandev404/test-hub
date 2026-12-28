import type { Config } from 'tailwindcss';

/**
 * Test Hub design tokens.
 * Palette: deep navy (trust / headings) + brand blue (primary actions, links)
 * + amber accent (price / highlight moments only). Neutrals are slate-based.
 * Text/background pairings meet WCAG AA on white or navy.
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0B1F4A', 50: '#EEF3FB', 100: '#D9E4F5', 200: '#B3C7E8',
          600: '#1B3A73', 700: '#14315F', 800: '#0E2550', 900: '#081633', 950: '#050F26',
        },
        brand: {
          DEFAULT: '#1D5FD6', 50: '#EEF4FE', 100: '#DCE9FD', 200: '#B9D2FB',
          500: '#2B6FE0', 600: '#1850B4', 700: '#14428F',
        },
        accent: { DEFAULT: '#D97706', 50: '#FFFBEB', 100: '#FEF3C7', 400: '#FBBF24', 500: '#F59E0B', 600: '#D97706', 700: '#B45309' },
        ink: '#1E293B',
        mist: '#F6F8FB',
        line: '#E2E8F0',
      },
      borderRadius: { xl2: '1rem', '2xl2': '1.25rem' },
      boxShadow: {
        card: '0 1px 2px rgba(11,31,74,.05), 0 8px 24px -12px rgba(11,31,74,.12)',
        lift: '0 2px 4px rgba(11,31,74,.06), 0 16px 40px -16px rgba(11,31,74,.22)',
        pop: '0 24px 60px -20px rgba(5,15,38,.45)',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'] },
      backgroundImage: {
        'hero-navy': 'radial-gradient(60rem 30rem at 85% -10%, rgba(43,111,224,.45), transparent 60%), radial-gradient(40rem 22rem at -10% 110%, rgba(245,158,11,.18), transparent 55%), linear-gradient(135deg, #050F26 0%, #0B1F4A 55%, #14315F 100%)',
        'band-navy': 'radial-gradient(50rem 24rem at 100% 0%, rgba(43,111,224,.35), transparent 60%), linear-gradient(120deg, #081633, #14315F)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: { 'fade-up': 'fade-up .45s ease-out both' },
    },
  },
  plugins: [],
};
export default config;
