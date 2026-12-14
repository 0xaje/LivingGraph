'use client';
import {useEffect, useRef, useState} from 'react';
import {useReducedMotion} from 'motion/react';

/** Digits scramble through 0–9 then settle left to right (360 ms). Reduced motion: no scramble. */
export function Scramble({text, duration = 360, className}: {text: string; duration?: number; className?: string}) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(text);
  const first = useRef(true);
  useEffect(() => {
    if (first.current || reduce) { first.current = false; setShown(text); return; }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const settled = Math.floor(p * text.length);
      setShown(text.split('').map((ch, i) => i < settled || !/\d/.test(ch) ? ch : String(Math.floor(Math.random() * 10))).join(''));
      if (p < 1) frame = requestAnimationFrame(tick); else setShown(text);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, duration, reduce]);
  return <span className={className}><span aria-hidden="true">{shown}</span><span className="sr-only">{text}</span></span>;
}

/** Counts up once when it enters the viewport (1.4 s). Renders the real value on the server and
 *  without JavaScript; only a counter that starts off screen is reset to 0 before it animates. */
export function Counter({value, className}: {value: number; className?: string}) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (reduce || !el) { setShown(value); return; }
    const box = el.getBoundingClientRect();
    if (box.top < innerHeight && box.bottom > 0) { setShown(value); return; }
    setShown(0);
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 1400);
        const eased = 1 - Math.pow(1 - p, 4);
        setShown(Math.round(value * eased));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, {threshold: 0.3});
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, [value, reduce]);
  return <span ref={ref} className={className}><span aria-hidden="true">{shown.toLocaleString('en-US')}</span><span className="sr-only">{value.toLocaleString('en-US')}</span></span>;
}
