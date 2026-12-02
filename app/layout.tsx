import '../styles/globals.css';
import '@livekit/components-styles';
import '@livekit/components-styles/prefabs';
import '../styles/wd.css';
import type { Metadata, Viewport } from 'next';
import { Anton, DM_Sans, Anonymous_Pro } from 'next/font/google';
import { Toaster } from 'react-hot-toast';

const display = Anton({ weight: '400', subsets: ['latin'], variable: '--wd-display', display: 'swap' });
const body = DM_Sans({ subsets: ['latin'], variable: '--wd-body', display: 'swap' });
const mono = Anonymous_Pro({ weight: ['400', '700'], subsets: ['latin'], variable: '--wd-mono', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://call.wireddiff.ca'),
  title: {
    default: 'Call with Josh · Wired Different',
    template: '%s · Wired Different',
  },
  description: 'Video calls with Josh at Wired Different. No downloads, no accounts. Tap the link, say hi.',
  robots: { index: false, follow: false },
  openGraph: {
    url: 'https://call.wireddiff.ca',
    siteName: 'Wired Different',
    title: 'Call with Josh · Wired Different',
    description: 'Tap the link, say hi. No downloads, no accounts.',
    images: [{ url: '/brand/wd-og.png', width: 1200, height: 630, type: 'image/png' }],
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: { rel: 'icon', url: '/favicon.ico' },
    apple: [{ rel: 'apple-touch-icon', url: '/brand/apple-touch.png', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body data-lk-theme="default">
        <Toaster />
        {children}
      </body>
    </html>
  );
}
