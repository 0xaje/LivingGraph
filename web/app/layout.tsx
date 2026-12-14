import type {Metadata, Viewport} from 'next';
import {IBM_Plex_Mono, Newsreader, Schibsted_Grotesk} from 'next/font/google';
import {Providers} from '@/components/site/Providers';
import {configuredChain} from '@/lib/gno/server';
import {publicURL} from '@/lib/site';
import './globals.css';

const newsreader = Newsreader({subsets: ['latin'], axes: ['opsz'], style: ['normal', 'italic'], variable: '--font-newsreader', display: 'swap'});
const schibsted = Schibsted_Grotesk({subsets: ['latin'], variable: '--font-schibsted', display: 'swap'});
const plex = IBM_Plex_Mono({subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex-mono', display: 'swap'});

export const metadata: Metadata = {
  metadataBase: new URL(publicURL()),
  title: {default: 'LivingGraph · The data changed. The answer remembers.', template: '%s · LivingGraph'},
  description: 'LivingGraph ties every result to the exact dataset revision and method that produced it, keeps that record on Gno.land, and lets anyone replay it.',
  applicationName: 'LivingGraph',
  openGraph: {siteName: 'LivingGraph', type: 'website'},
  twitter: {card: 'summary_large_image'},
};

export const viewport: Viewport = {
  themeColor: [{media: '(prefers-color-scheme: dark)', color: '#0C0D10'}, {media: '(prefers-color-scheme: light)', color: '#F4F2EC'}],
  width: 'device-width', initialScale: 1,
};

export default async function RootLayout({children}: {children: React.ReactNode}) {
  const chain = await configuredChain();
  return (
    <html lang="en" suppressHydrationWarning className={`${newsreader.variable} ${schibsted.variable} ${plex.variable}`}>
      <body className="bg-bg text-ink antialiased">
        <Providers chain={chain}>{children}</Providers>
      </body>
    </html>
  );
}
