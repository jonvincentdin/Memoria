import type { Config } from 'tailwindcss'

/**
 * Tailwind CSS configuration combining Memoria's original forest/paper brand
 * palette and serif display wordmark with minimalist rounded iOS-style geometry.
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Iowan Old Style"', '"Palatino Linotype"', '"Book Antiqua"', 'Georgia', 'serif'],
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Segoe UI"',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        paper: '#F7F7EF',
        surface: '#FFFFF9',
        surfaceMuted: '#EFF0E4',
        ink: '#22312B',
        inkSoft: '#515F53',
        inkFaint: '#636E5E',
        action: '#2B4837',
        actionHover: '#223B2C',
        accent: '#D5E39E',
        accentSoft: '#E9EFD0',
        accentDark: '#496327',
        panel: '#243B2F',
        line: '#DDE0D2',
      },
      boxShadow: {
        card: '0 2px 12px rgba(34, 49, 43, 0.045), 0 1px 2px rgba(34, 49, 43, 0.03)',
        'card-hover': '0 10px 28px rgba(34, 49, 43, 0.08), 0 2px 6px rgba(34, 49, 43, 0.04)',
        sheet: '0 24px 60px rgba(22, 38, 28, 0.18), 0 4px 16px rgba(22, 38, 28, 0.08)',
      },
    },
  },
  plugins: [],
}

export default config
