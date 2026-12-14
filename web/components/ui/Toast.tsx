'use client';
import {useEffect, useState} from 'react';
import {cn} from '@/lib/cn';

type ToastItem = {id: number; text: string; tone: 'info' | 'success' | 'error'};
let push: ((t: Omit<ToastItem, 'id'>) => void) | null = null;
let seq = 0;

export function toast(t: Omit<ToastItem, 'id'>) { push?.(t); }

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    push = t => {
      const id = ++seq;
      setItems(list => [...list.slice(-2), {...t, id}]);
      setTimeout(() => setItems(list => list.filter(i => i.id !== id)), 5000);
    };
    return () => { push = null; };
  }, []);
  return (
    <div role="status" aria-live="polite" className="fixed z-[80] top-3 inset-x-3 md:inset-x-auto md:top-auto md:bottom-6 md:right-6 flex flex-col gap-2 items-center md:items-end pointer-events-none">
      {items.map(i => (
        <div key={i.id} className={cn('rise pointer-events-auto rounded-2xl px-4 py-3 text-sm font-semibold shadow-[var(--shadow-float)] border bg-surface',
          i.tone === 'success' && 'border-verified/40 text-verified', i.tone === 'error' && 'border-danger/40 text-danger', i.tone === 'info' && 'border-line-strong text-ink')}>
          {i.text}
        </div>
      ))}
    </div>
  );
}
