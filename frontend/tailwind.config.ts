import type { Config } from 'tailwindcss'

/**
 * Tailwind CSS configuration for Memoria's Apple-inspired minimalist UI.
 * Uses Apple's system font stack (SF Pro / -apple-system) and soft neutral palette.
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Segoe UI"',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        apple: {
          bg: '#F5F5F7',
          surface: '#FFFFFF',
          ink: '#1D1D1F',
          secondary: '#6E6E73',
          tertiary: '#86868B',
          blue: '#0071E3',
          blueHover: '#0077ED',
          green: '#34C759',
          orange: '#FF9500',
          red: '#FF3B30',
        },
      },
      boxShadow: {
        card: '0 2px 12px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.03)',
        'card-hover': '0 8px 28px rgba(0, 0, 0, 0.07), 0 2px 6px rgba(0, 0, 0, 0.04)',
        sheet: '0 24px 60px rgba(0, 0, 0, 0.16), 0 4px 16px rgba(0, 0, 0, 0.08)',
      },
    },
  },
  plugins: [],
}

export default config
