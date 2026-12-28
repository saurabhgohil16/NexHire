/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Onest', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Onest', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        background: 'rgb(var(--nh-background) / <alpha-value>)',
        surface: 'rgb(var(--nh-surface) / <alpha-value>)',
        'surface-muted': 'rgb(var(--nh-surface-muted) / <alpha-value>)',
        'surface-elevated': 'rgb(var(--nh-surface-elevated) / <alpha-value>)',
        foreground: 'rgb(var(--nh-foreground) / <alpha-value>)',
        muted: 'rgb(var(--nh-muted) / <alpha-value>)',
        subtle: 'rgb(var(--nh-subtle) / <alpha-value>)',
        border: 'rgb(var(--nh-border) / <alpha-value>)',
        'border-strong': 'rgb(var(--nh-border-strong) / <alpha-value>)',
        primary: 'rgb(var(--nh-primary) / <alpha-value>)',
        'primary-hover': 'rgb(var(--nh-primary-hover) / <alpha-value>)',
        'primary-soft': 'rgb(var(--nh-primary-soft) / <alpha-value>)',
        'primary-foreground': 'rgb(var(--nh-primary-foreground) / <alpha-value>)',
        accent: 'rgb(var(--nh-accent) / <alpha-value>)',
        success: 'rgb(var(--nh-success) / <alpha-value>)',
        'success-soft': 'rgb(var(--nh-success-soft) / <alpha-value>)',
        warning: 'rgb(var(--nh-warning) / <alpha-value>)',
        'warning-soft': 'rgb(var(--nh-warning-soft) / <alpha-value>)',
        destructive: 'rgb(var(--nh-destructive) / <alpha-value>)',
        'destructive-soft': 'rgb(var(--nh-destructive-soft) / <alpha-value>)',
        info: 'rgb(var(--nh-info) / <alpha-value>)',
        'info-soft': 'rgb(var(--nh-info-soft) / <alpha-value>)',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(15, 23, 42, 0.04), 0 1px 3px 0 rgba(15, 23, 42, 0.03)',
        'card-hover': '0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
        elevated: '0 12px 32px -8px rgba(15, 23, 42, 0.12), 0 4px 8px -4px rgba(15, 23, 42, 0.06)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
