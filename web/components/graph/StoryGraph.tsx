'use client';
import {useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';
import {cn} from '@/lib/cn';
import type {StoryStep} from '@/lib/data/home';

const spring = {type: 'spring' as const, stiffness: 120, damping: 20};

function Node({x, y, w, label, kind, shown, highlight}: {x: number; y: number; w: number; label: string; kind: 'dataset' | 'method' | 'fork' | 'run' | 'forkrun'; shown: boolean; highlight?: boolean}) {
  const fork = kind === 'fork' || kind === 'forkrun';
  return (
    <motion.g initial={false} animate={{opacity: shown ? 1 : 0, scale: shown ? 1 : 0.9}} transition={spring} style={{transformOrigin: `${x + w / 2}px ${y + 20}px`}}>
      <rect x={x} y={y} width={w} height="40" rx="10" fill={kind === 'forkrun' ? 'var(--fork-soft)' : 'var(--surface)'}
        stroke={highlight ? 'var(--accent)' : fork ? 'var(--fork)' : 'var(--line-strong)'} strokeDasharray={fork ? '5 4' : undefined} />
      {kind === 'dataset' && <circle cx={x + 18} cy={y + 20} r="5" fill="none" stroke="var(--verified)" strokeWidth="1.6" />}
      {(kind === 'method' || kind === 'fork') && <path d={`M${x + 18} ${y + 15}l5 5-5 5-5-5z`} fill="none" stroke={fork ? 'var(--fork)' : 'var(--accent)'} strokeWidth="1.6" />}
      {(kind === 'run' || kind === 'forkrun') && <rect x={x + 13} y={y + 15} width="10" height="10" rx="2" fill="none" stroke={fork ? 'var(--fork)' : 'var(--ink-2)'} strokeWidth="1.6" />}
      <text x={x + 30} y={y + 24} fontFamily="var(--font-plex-mono), monospace" fontSize="11" fill={fork ? 'var(--fork)' : 'var(--ink)'}>{label}</text>
    </motion.g>
  );
}

function Edge({d, shown, fork, selected}: {d: string; shown: boolean; fork?: boolean; selected?: boolean}) {
  return (
    <motion.path d={d} fill="none" initial={false} animate={{pathLength: shown ? 1 : 0, opacity: shown ? 1 : 0}} transition={spring}
      stroke={fork ? 'var(--fork)' : selected ? 'var(--accent)' : 'var(--ink-2)'} strokeWidth={selected ? 2.4 : 1.6}
      strokeDasharray={fork ? '5 5' : undefined} className={cn(fork && shown && 'flow-dash')} />
  );
}

export function LineageSVG({stage, labels}: {stage: number; labels: {dataset: string; base: string; fork: string; runs: [string, string, string]}}) {
  return (
    <svg viewBox="0 0 520 330" className="w-full h-full" role="img"
      aria-label={`Lineage graph at step ${stage}: ${labels.dataset} revisions feed ${labels.base}; ${labels.fork} forks it.`}>
      <Edge d="M120 90 C180 90 180 120 238 120" shown={stage >= 2} selected={stage === 2 || stage === 6} />
      <Edge d="M120 230 C180 230 180 130 238 126" shown={stage >= 4} selected={stage === 4} />
      <Edge d="M120 230 C190 230 190 236 238 236" shown={stage >= 5} fork />
      <Edge d="M340 120 C380 120 380 64 412 64" shown={stage >= 2} selected={stage === 2 || stage === 6} />
      <Edge d="M340 126 C380 126 380 160 412 160" shown={stage >= 4} selected={stage === 4} />
      <Edge d="M340 236 C380 236 380 262 412 262" shown={stage >= 5} fork />
      <Edge d="M290 142 L290 216" shown={stage >= 5} fork />
      <Node x={16} y={70} w={104} label={`${labels.dataset} v1`} kind="dataset" shown={stage >= 1} highlight={stage === 1 || stage === 6} />
      <Node x={16} y={210} w={104} label={`${labels.dataset} v2`} kind="dataset" shown={stage >= 3} highlight={stage === 3} />
      <Node x={238} y={102} w={104} label="mean" kind="method" shown={stage >= 2} />
      <Node x={238} y={216} w={104} label="peak · fork" kind="fork" shown={stage >= 5} />
      <Node x={412} y={44} w={96} label={labels.runs[0]} kind="run" shown={stage >= 2} highlight={stage === 6} />
      <Node x={412} y={140} w={96} label={labels.runs[1]} kind="run" shown={stage >= 4} />
      <Node x={412} y={242} w={96} label={labels.runs[2]} kind="forkrun" shown={stage >= 5} />
    </svg>
  );
}

/** Sticky lineage graph keyed to six steps. Each step becomes active as it reaches the middle of the viewport. */
export function StoryGraph({steps, real, labels, diff}: {steps: StoryStep[]; real: boolean; labels: Parameters<typeof LineageSVG>[0]['labels']; diff: {same: string; methods: string; delta: string}}) {
  const [stage, setStage] = useState(1);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setStage(Number((e.target as HTMLElement).dataset.stage));
    }, {rootMargin: '-45% 0px -45% 0px'});
    refs.current.forEach(el => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const current = steps[stage - 1];
  const panel = (s: number, inline = false) => (
    <div className={cn('rounded-[24px] border border-line-strong bg-surface p-5 sm:p-6 flex flex-col gap-4', !inline && 'lg:sticky lg:top-24')}>
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <span className={cn('font-mono text-[11px] px-2.5 py-1 rounded-full border uppercase', s === 5 ? 'text-fork border-fork/40' : 'text-accent border-accent/40')}>
          Step {s} · {steps[s - 1]?.when}
        </span>
        {!real && <span className="font-mono text-[11px] text-ink-3 border border-line-strong px-2.5 py-1 rounded-full">ILLUSTRATIVE PATH</span>}
      </div>
      <div tabIndex={0} role="region" aria-label="Lineage diagram, scrolls sideways" className="relative h-[260px] sm:h-[330px] rounded-2xl bg-bg border border-line dot-grid scrollbox">
        <div className="min-w-[460px] h-full"><LineageSVG stage={s} labels={labels} /></div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[['Same input', diff.same], ['Methods', diff.methods], ['Difference', diff.delta]].map(([k, v], i) => (
          <div key={k} className="min-w-0 p-3 rounded-xl bg-bg flex flex-col gap-1">
            <span className="text-[12px] text-ink-3">{k}</span>
            <span className={cn('font-mono text-[13px] break-words', i === 2 && 'text-fork')}>{s >= 5 ? v : '—'}</span>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="grid gap-12 lg:grid-cols-2 items-start">
      <ol className="flex flex-col">
        {steps.map((step, i) => (
          <li key={i} ref={el => { refs.current[i] = el; }} data-stage={i + 1}
            className={cn('py-5 border-t border-line grid grid-cols-[96px_minmax(0,1fr)] sm:grid-cols-[110px_minmax(0,1fr)] gap-4 transition-colors duration-300 lg:min-h-[150px]', stage === i + 1 ? '' : 'lg:[&_*]:!text-ink-3')}>
            <span className={cn('font-mono text-[12px] pt-1', stage === i + 1 ? (i === 4 ? 'text-fork' : 'text-accent') : 'text-ink-3')}>{step.when}</span>
            <div className="flex flex-col gap-1.5">
              <span className="font-bold text-[17px]">{step.title}</span>
              <span className="text-[14.5px] leading-relaxed text-ink-2">{step.body}</span>
              <div className="lg:hidden mt-4">{panel(i + 1, true)}</div>
            </div>
          </li>
        ))}
      </ol>
      <div className="hidden lg:block lg:sticky lg:top-24" aria-live="polite">
        {panel(stage)}
        <p className="sr-only">{current?.title}</p>
      </div>
    </div>
  );
}
