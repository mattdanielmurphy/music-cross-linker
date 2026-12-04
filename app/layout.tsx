import type { Metadata } from 'next';
import UrlTipFooter from './components/UrlTipFooter';
import './globals.css';
import MuzakProvider from './components/MuzakProvider';

export const metadata: Metadata = {
  title: {
    default: 'Slub Music - Universal Music Links',
    template: '%s | Slub Music',
  },
  description: 'Search and cross-link tracks across YouTube, Spotify, and Apple Music.',
  openGraph: {
    title: 'Slub Music - Universal Music Links',
    description: 'Search and cross-link tracks across YouTube, Spotify, and Apple Music.',
    siteName: 'Slub Music',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Slub Music - Universal Music Links',
    description: 'Search and cross-link tracks across YouTube, Spotify, and Apple Music.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <MuzakProvider>{children}</MuzakProvider>
        <UrlTipFooter />
      </body>
    </html>
  );
}
