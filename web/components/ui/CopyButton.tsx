'use client';
import {useState} from 'react';
import {Check, Copy} from 'lucide-react';
import {cn} from '@/lib/cn';
import {toast} from './Toast';

export function CopyButton({value, label = 'Copy', className, showLabel = false}: {value: string; label?: string; className?: string; showLabel?: boolean}) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      toast({text: 'Copied', tone: 'success'});
      setTimeout(() => setDone(false), 1600);
    } catch {
      toast({text: 'Copy failed. Select the text and copy it manually.', tone: 'error'});
    }
  }
  return (
    <button type="button" onClick={copy} aria-label={label} title={label}
      className={cn('inline-flex items-center justify-center gap-2 min-h-11 min-w-11 rounded-full text-ink-3 hover:text-ink transition-colors duration-[120ms]', showLabel && 'px-4 border border-line-strong text-ink-2 text-sm font-semibold', className)}>
      {done ? <Check size={16} aria-hidden="true" className="text-verified" /> : <Copy size={16} aria-hidden="true" />}
      {showLabel && <span>{done ? 'Copied' : label}</span>}
    </button>
  );
}
