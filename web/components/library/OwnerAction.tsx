'use client';
import Link from 'next/link';
import type {ReactNode} from 'react';
import {useWallet} from '@/components/site/WalletProvider';
import {buttonClass} from '@/components/ui/Button';

/** Renders only for the connected owner. It never prompts the wallet; it reads the account already shared. */
export function OwnerAction({owner, href, children}: {owner: string; href: string; children: ReactNode}) {
  const {account} = useWallet();
  if (!account || account.address !== owner) return null;
  return <Link href={href} className={buttonClass('primary', 'md')}>{children}</Link>;
}
