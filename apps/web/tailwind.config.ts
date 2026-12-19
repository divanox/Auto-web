import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/form-engine/src/**/*.{ts,tsx}',
    '../../packages/themes/*/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        /* Stitch Design System — World 1: Platform Super-Admin Console */
        'admin-sidebar': '#0F172A',
        'on-admin-sidebar': '#F8FAFC',
        'admin-sidebar-muted': '#94A3B8',
        'admin-sidebar-hover': '#1E293B',
        'admin-accent': '#D97706',
        'admin-accent-soft': '#FEF3C7',
        'on-admin-accent-soft': '#92400E',
        /* Stitch Design System — World 2 & 3: Tenant Studio & Public Brand */
        'client-brand': {
          DEFAULT: '#1E3A8A',
          soft: '#EFF6FF',
          hover: '#172554',
          foreground: '#1E40AF',
        },
        /* Stitch Design System — Status Semantics */
        status: {
          'draft-bg': '#F1F5F9',
          'draft-text': '#475569',
          'review-bg': '#EFF6FF',
          'review-text': '#1D4ED8',
          'approved-bg': '#F5F3FF',
          'approved-text': '#6D28D9',
          'published-bg': '#ECFDF5',
          'published-text': '#047857',
          'suspended-bg': '#FEF2F2',
          'suspended-text': '#B91C1C',
          'warning-bg': '#FFFBEB',
          'warning-text': '#B45309',
        },
        /* Stitch Light Surfaces */
        'light-primary': '#091426',
        'light-primary-container': '#1E293B',
        'light-on-primary': '#FFFFFF',
        'light-background': '#F8FAFC',
        'light-surface': '#FFFFFF',
        'light-surface-container-low': '#F8FAFC',
        'light-surface-container': '#F1F5F9',
        'light-surface-container-high': '#E2E8F0',
        'light-on-surface': '#0F172A',
        'light-on-surface-variant': '#475569',
        'light-outline': '#64748B',
        'light-outline-variant': '#E2E8F0',
        'light-error': '#B91C1C',
      },
      borderRadius: {
        lg: 'var(--radius-lg)',
        md: 'var(--radius-md)',
        DEFAULT: 'var(--radius)',
        sm: 'var(--radius-sm)',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-spline-sans-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
