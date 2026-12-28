import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './globals.css';

export const metadata: Metadata = {
  title: 'Daily health log',
  description: 'Food, water, weight, sleep, steps and workouts in one place.',
  applicationName: 'Daily health log',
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

// Runs before the app loads, because the browser may offer installing only once and very early.
const KEEP_INSTALL_PROMPT = "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.installEvent=e})";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh pb-[calc(88px+env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pt-[max(20px,env(safe-area-inset-top))]">
        <script dangerouslySetInnerHTML={{ __html: KEEP_INSTALL_PROMPT }} />
        <div className="mx-auto flex max-w-2xl flex-col gap-5">{children}</div>
      </body>
    </html>
  );
}
