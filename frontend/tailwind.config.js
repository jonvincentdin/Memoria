/**
 * Tailwind CSS configuration combining Memoria's original forest/paper brand
 * palette and serif display wordmark with minimalist rounded iOS-style geometry.
 * Semantic colors read from CSS custom properties so Light and Dark modes
 * work uniformly across all components and pages.
 */
const config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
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
        mono: ['"Cascadia Code"', '"SFMono-Regular"', 'Consolas', 'monospace'],
      },
      colors: {
        paper: 'rgb(var(--color-paper) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        surfaceMuted: 'rgb(var(--color-surface-muted) / <alpha-value>)',
        surfaceRaised: 'rgb(var(--color-surface-raised) / <alpha-value>)',
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        inkSoft: 'rgb(var(--color-ink-soft) / <alpha-value>)',
        inkFaint: 'rgb(var(--color-ink-faint) / <alpha-value>)',
        action: 'rgb(var(--color-action) / <alpha-value>)',
        actionHover: 'rgb(var(--color-action-hover) / <alpha-value>)',
        actionForeground: 'rgb(var(--color-action-foreground) / <alpha-value>)',
        accent: 'rgb(var(--color-accent) / <alpha-value>)',
        accentSoft: 'rgb(var(--color-accent-soft) / <alpha-value>)',
        accentDark: 'rgb(var(--color-accent-dark) / <alpha-value>)',
        panel: 'rgb(var(--color-panel) / <alpha-value>)',
        panelForeground: 'rgb(var(--color-panel-foreground) / <alpha-value>)',
        line: 'rgb(var(--color-line) / <alpha-value>)',
        lineStrong: 'rgb(var(--color-line-strong) / <alpha-value>)',
        success: 'rgb(var(--color-success) / <alpha-value>)',
        warning: 'rgb(var(--color-warning) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)',
        memory: 'rgb(var(--color-memory) / <alpha-value>)',
        memorySoft: 'rgb(var(--color-memory-soft) / <alpha-value>)',
        study: 'rgb(var(--color-study) / <alpha-value>)',
        studySoft: 'rgb(var(--color-study-soft) / <alpha-value>)',
        book: 'rgb(var(--color-book) / <alpha-value>)',
        bookSoft: 'rgb(var(--color-book-soft) / <alpha-value>)',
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
