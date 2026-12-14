'use client';
import {useEffect} from 'react';
import Lenis from 'lenis';

/** Lenis smooth scroll on marketing pages only; off under reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({lerp: 0.11});
    let frame = requestAnimationFrame(function raf(t) { lenis.raf(t); frame = requestAnimationFrame(raf); });
    return () => { cancelAnimationFrame(frame); lenis.destroy(); };
  }, []);
  return null;
}
