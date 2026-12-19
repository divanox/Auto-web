import type { Metadata } from 'next';
import { Inter, Spline_Sans_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { FormEngineProvider } from '@/components/FormEngineProvider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-spline-sans-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Auto-web Platform',
  description: 'Multi-tenant configurable website builder with RBAC, workflow approvals, and schema-driven forms.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${splineSansMono.variable}`}>
      <body className="font-sans antialiased bg-background text-foreground">
        <FormEngineProvider>{children}</FormEngineProvider>
      </body>
    </html>
  );
}
