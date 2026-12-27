import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './globals.css';

export const metadata: Metadata = {
  title: 'Daily food log',
  description: 'Log what you eat and track calories, protein, carbs, fat and fibre.',
  applicationName: 'Daily food log',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f5f0' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1411' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh pb-10 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pt-[max(20px,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-2xl flex-col gap-5">{children}</div>
      </body>
    </html>
  );
}
