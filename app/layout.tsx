import '../styles/globals.css';
import '@livekit/components-styles';
import '@livekit/components-styles/prefabs';
import '../styles/wd.css';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Toaster } from 'react-hot-toast';

// The 2027 brand fonts, as files here (same ones as the website): Barlow Condensed for headlines, Space Grotesk for
// everything else.
const display = localFont({
  src: '../public/fonts/barlow-condensed-700.woff',
  weight: '700',
  variable: '--wd-display',
});
const body = localFont({
  src: [
    { path: '../public/fonts/space-grotesk-400.woff', weight: '400' },
    { path: '../public/fonts/space-grotesk-700.woff', weight: '700' },
  ],
  variable: '--wd-body',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://call.wireddiff.ca'),
  title: {
    default: 'Call with Josh · Wired Different',
    template: '%s · Wired Different',
  },
  description:
    'Video calls with Josh at Wired Different. No downloads, no accounts. Tap the link, say hi.',
  robots: { index: false, follow: false },
  openGraph: {
    url: 'https://call.wireddiff.ca',
    siteName: 'Wired Different',
    title: 'Call with Josh · Wired Different',
    description: 'Tap the link, say hi. No downloads, no accounts.',
    images: [{ url: '/brand/og-2027.png', width: 1200, height: 630, type: 'image/png' }],
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: { rel: 'icon', url: '/brand/icon-2027.png' },
    apple: [{ rel: 'apple-touch-icon', url: '/brand/apple-touch-2027.png', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0a0b',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body data-lk-theme="default">
        <Toaster />
        {children}
      </body>
    </html>
  );
}
