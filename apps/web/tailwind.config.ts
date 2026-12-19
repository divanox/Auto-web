import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/form-engine/src/**/*.{ts,tsx}',
    '../../packages/themes/*/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-source-code-pro)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
