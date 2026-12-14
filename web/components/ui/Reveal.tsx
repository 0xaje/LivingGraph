'use client';
import {useEffect, useRef, type ReactNode} from 'react';

/** Fade-up once when 8% into view. Content stays visible if JavaScript never runs. */
export function Reveal({children, className, as: As = 'div', delay = 0}: {children: ReactNode; className?: string; as?: 'div' | 'section' | 'li'; delay?: number}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { el.classList.add('is-visible'); return; }
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { el.classList.add('is-visible'); io.disconnect(); }
    }, {threshold: 0.08});
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <As ref={ref as never} data-reveal="" className={className} style={delay ? {transitionDelay: `${delay}ms`} : undefined}>{children}</As>;
}
