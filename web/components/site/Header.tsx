'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useState} from 'react';
import {Dialog as D} from 'radix-ui';
import {Menu, X, ArrowRight} from 'lucide-react';
import {LogoMark, Wordmark} from '@/components/brand/Logo';
import {cn} from '@/lib/cn';
import {NetworkPill, DataLabel} from './NetworkPill';
import {ThemeToggle} from './ThemeToggle';
import {ConnectButton} from './WalletSheet';
import {ContinueBanner} from './ContinueBanner';

export const nav = [
  {href: '/atlas', label: 'Atlas'},
  {href: '/records', label: 'Records'},
  {href: '/contribute', label: 'Contribute'},
  {href: '/developers', label: 'Developers'},
  {href: '/methodology', label: 'Methodology'},
];

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className={cn('sticky top-0 z-40 border-b border-line backdrop-blur-[14px] transition-[background-color] duration-200',
      scrolled ? 'bg-[color-mix(in_srgb,var(--bg)_88%,transparent)]' : 'bg-[color-mix(in_srgb,var(--bg)_72%,transparent)]')}>
      <div className={cn('container-lg flex items-center gap-4 lg:gap-7 transition-[padding] duration-200', scrolled ? 'py-2' : 'py-3')}>
        <Link href="/" className="flex items-center gap-2.5 min-h-11 shrink-0" aria-label="LivingGraph home">
          <LogoMark /><Wordmark />
        </Link>
        <nav aria-label="Primary" className="hidden lg:flex gap-1 text-sm text-ink-2">
          {nav.map(item => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
                className={cn('px-3 h-11 inline-flex items-center rounded-full transition-colors duration-[120ms] hover:text-ink', active && 'bg-surface-2 text-ink')}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2"><NetworkPill /><DataLabel className="hidden 2xl:inline-flex" /></div>
          <NetworkPill compact className="md:hidden" />
          <ThemeToggle className="hidden sm:inline-grid" />
          <ConnectButton className="hidden sm:inline-flex" />
          <D.Root open={open} onOpenChange={setOpen}>
            <D.Trigger aria-label="Open menu" className="lg:hidden inline-grid place-items-center size-11 rounded-full border border-line text-ink">
              <Menu size={20} aria-hidden="true" />
            </D.Trigger>
            <D.Portal>
              <D.Content className="fixed inset-0 z-[65] bg-bg flex flex-col overflow-y-auto">
                <D.Title className="sr-only">Menu</D.Title>
                <D.Description className="sr-only">Site navigation, theme and wallet</D.Description>
                <div className="container-lg flex items-center justify-between py-3">
                  <Link href="/" className="flex items-center gap-2.5 min-h-11" onClick={() => setOpen(false)}><LogoMark /><Wordmark /></Link>
                  <D.Close aria-label="Close menu" className="inline-grid place-items-center size-11 rounded-full border border-line"><X size={20} aria-hidden="true" /></D.Close>
                </div>
                <nav aria-label="Primary" className="container-lg flex flex-col mt-6">
                  {[...nav, {href: '/compare', label: 'Compare'}, {href: '/receipts', label: 'Receipts'}, {href: '/me', label: 'My workspace'}].map((item, i) => (
                    <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                      className="rise serif text-[40px] leading-tight tracking-[-0.03em] py-2.5 border-b border-line flex items-center justify-between"
                      style={{animationDelay: `${i * 40}ms`}}>
                      {item.label}<ArrowRight size={22} className="text-ink-3" aria-hidden="true" />
                    </Link>
                  ))}
                </nav>
                <div className="container-lg mt-auto py-8 flex flex-wrap items-center gap-3">
                  <ConnectButton /><ThemeToggle /><NetworkPill /><DataLabel />
                </div>
              </D.Content>
            </D.Portal>
          </D.Root>
        </div>
      </div>
      <ContinueBanner />
    </header>
  );
}
