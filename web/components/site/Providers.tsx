'use client';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {ThemeProvider} from 'next-themes';
import {MotionConfig} from 'motion/react';
import {useEffect, useState, type ReactNode} from 'react';
import {NetworkProvider} from './NetworkProvider';
import {WalletProvider} from './WalletProvider';
import {WalletSheet} from './WalletSheet';
import {Toaster} from '@/components/ui/Toast';

export function Providers({chain, children}: {chain: string | null; children: ReactNode}) {
  const [client] = useState(() => new QueryClient({defaultOptions: {queries: {staleTime: 20000, retry: 1, refetchOnWindowFocus: false}}}));
  useEffect(() => { document.documentElement.classList.add('js'); }, []);
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={client}>
          <NetworkProvider chain={chain}>
            <WalletProvider chain={chain}>
              {children}
              <WalletSheet />
              <Toaster />
            </WalletProvider>
          </NetworkProvider>
        </QueryClientProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
