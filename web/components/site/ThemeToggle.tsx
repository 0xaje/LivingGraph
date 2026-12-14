'use client';
import {useTheme} from 'next-themes';
import {Moon, Sun} from 'lucide-react';
import {useEffect, useState} from 'react';
import {IconButton} from '@/components/ui/Button';

export function ThemeToggle({className}: {className?: string}) {
  const {resolvedTheme, setTheme} = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = !mounted || resolvedTheme !== 'light';
  return (
    <IconButton label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(dark ? 'light' : 'dark')} className={className}>
      {dark ? <Sun size={17} strokeWidth={1.8} aria-hidden="true" /> : <Moon size={17} strokeWidth={1.8} aria-hidden="true" />}
    </IconButton>
  );
}
