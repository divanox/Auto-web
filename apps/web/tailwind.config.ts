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
        /* Refined Neutral Hairline Tokens */
        'admin-sidebar': '#F7F7F8',
        'on-admin-sidebar': '#111315',
        'admin-sidebar-muted': '#525866',
        'admin-sidebar-hover': '#EFEFF1',
        'admin-accent': '#111315',
        'admin-accent-soft': '#F4F4F5',
        'on-admin-accent-soft': '#3F3F46',
        'client-brand': {
          DEFAULT: '#18181B',
          soft: '#F4F4F5',
          hover: '#27272A',
          foreground: '#111315',
        },
        /* Restrained Semantic Status Tokens */
        status: {
          'draft-bg': '#F4F4F5',
          'draft-text': '#52525B',
          'review-bg': '#F0F4F8',
          'review-text': '#1E3A5F',
          'approved-bg': '#F4F3F8',
          'approved-text': '#3F3B6C',
          'published-bg': '#ECFDF3',
          'published-text': '#065F46',
          'suspended-bg': '#FEF3F2',
          'suspended-text': '#B42318',
          'warning-bg': '#FFFAEB',
          'warning-text': '#B54708',
        },
        'light-primary': '#111315',
        'light-primary-container': '#27272A',
        'light-on-primary': '#FFFFFF',
        'light-background': '#FFFFFF',
        'light-surface': '#FFFFFF',
        'light-surface-container-low': '#F7F7F8',
        'light-surface-container': '#F4F4F5',
        'light-surface-container-high': '#E5E7EB',
        'light-on-surface': '#111315',
        'light-on-surface-variant': '#525866',
        'light-outline': '#6B7280',
        'light-outline-variant': '#E5E7EB',
        'light-error': '#B42318',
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
