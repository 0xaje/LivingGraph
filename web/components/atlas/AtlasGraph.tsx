'use client';
import {useLayoutEffect, useRef, useState, type KeyboardEvent} from 'react';
import {useRouter} from 'next/navigation';
import {GitFork} from 'lucide-react';
import type {AtlasNode, NodeKind} from '@/lib/atlas';
import {formatMilli} from '@/lib/format';
import {cn} from '@/lib/cn';

const lanes: {kind: NodeKind; title: string}[] = [
  {kind: 'dataset', title: 'Datasets'},
  {kind: 'method', title: 'Methods'},
  {kind: 'run', title: 'Recorded runs'},
];

type Anchor = {lx: number; rx: number; y: number};

/** Three lanes joined by the strand. Nodes are buttons with a roving tab stop: arrows move, Enter opens. */
export function AtlasGraph({nodes, selected, onSelect, highlight}:
  {nodes: AtlasNode[]; selected: string | null; onSelect: (key: string) => void; highlight: Set<string> | null}) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const [anchors, setAnchors] = useState<Map<string, Anchor>>(new Map());
  const [size, setSize] = useState({w: 0, h: 0});
  const [active, setActive] = useState<string | null>(selected ?? nodes[0]?.key ?? null);
  // Order each lane by where its parents sit in the previous lane, so strands cross as little as possible.
  const byLane: AtlasNode[][] = [];
  for (const l of lanes) {
    const prev = byLane[byLane.length - 1];
    const rank = (n: AtlasNode) => prev ? Math.min(...n.from.map(f => prev.findIndex(p => p.key === f)).filter(i => i >= 0), 1e6) : 0;
    byLane.push(nodes.filter(n => n.kind === l.kind).map((n, i) => ({n, i, r: rank(n)})).sort((a, b) => a.r - b.r || a.i - b.i).map(x => x.n));
  }
  const visible = new Set(nodes.map(n => n.key));
  const tabStop = active && visible.has(active) ? active : nodes[0]?.key;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const next = new Map<string, Anchor>();
      for (const [key, b] of refs.current) {
        const r = b.getBoundingClientRect();
        next.set(key, {lx: r.left - base.left, rx: r.right - base.left, y: r.top - base.top + r.height / 2});
      }
      setAnchors(next);
      setSize({w: base.width, h: base.height});
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [nodes]);

  function move(e: KeyboardEvent, node: AtlasNode) {
    const lane = lanes.findIndex(l => l.kind === node.kind);
    const list = byLane[lane];
    const i = list.findIndex(n => n.key === node.key);
    let target: AtlasNode | undefined;
    if (e.key === 'ArrowDown') target = list[Math.min(list.length - 1, i + 1)];
    else if (e.key === 'ArrowUp') target = list[Math.max(0, i - 1)];
    else if (e.key === 'Home') target = list[0];
    else if (e.key === 'End') target = list[list.length - 1];
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      for (let l = lane + dir; l >= 0 && l < lanes.length && !target; l += dir) {
        const other = byLane[l];
        target = dir > 0 ? other.find(n => n.from.includes(node.key)) : other.find(n => node.from.includes(n.key));
        target ??= other[Math.min(other.length - 1, i)];
      }
    } else if (e.key === 'Enter') { e.preventDefault(); router.push(node.href); return; }
    else if (e.key === ' ') { e.preventDefault(); onSelect(node.key); return; }
    if (!target) return;
    e.preventDefault();
    setActive(target.key);
    refs.current.get(target.key)?.focus();
  }

  const edges = nodes.flatMap(n => n.from.filter(f => visible.has(f)).map(f => ({from: f, to: n.key, fork: n.isFork && n.kind === 'method'})));

  return (
    <div ref={box} className="relative">
      <svg aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-visible" width={size.w} height={size.h}>
        {edges.map(({from, to, fork}) => {
          const a = anchors.get(from), b = anchors.get(to);
          if (!a || !b) return null;
          const sameLane = Math.abs(a.lx - b.lx) < 4;
          const lit = !highlight || (highlight.has(from) && highlight.has(to));
          const d = sameLane
            ? `M ${a.rx} ${a.y} C ${a.rx + 36} ${a.y}, ${b.rx + 36} ${b.y}, ${b.rx} ${b.y}`
            : `M ${a.rx} ${a.y} C ${(a.rx + b.lx) / 2} ${a.y}, ${(a.rx + b.lx) / 2} ${b.y}, ${b.lx} ${b.y}`;
          return (
            <path key={from + to} d={d} fill="none" strokeLinecap="round"
              stroke={fork ? 'var(--fork)' : lit && highlight ? 'var(--accent)' : 'var(--line-strong)'}
              strokeWidth={lit && highlight ? 2 : 1.4} strokeDasharray={fork ? '5 5' : undefined}
              opacity={lit ? 1 : 0.25} className="transition-[opacity,stroke] duration-200" />
          );
        })}
      </svg>
      <div className="relative grid grid-cols-3 gap-6 sm:gap-14 lg:gap-20">
        {lanes.map((lane, li) => (
          <div key={lane.kind} role="group" aria-label={`${lane.title}, ${byLane[li].length}`} className="flex flex-col gap-2.5 min-w-0">
            <h3 className="eyebrow text-ink-3 mb-2 flex items-center gap-2">{lane.title}<span className="text-ink-3/70">{byLane[li].length}</span></h3>
            {byLane[li].length === 0 && <p className="text-[13px] text-ink-3 border border-dashed border-line rounded-2xl p-4">None loaded</p>}
            {byLane[li].map(n => {
              const on = selected === n.key;
              const dim = highlight != null && !highlight.has(n.key);
              return (
                <button key={n.key} ref={el => { if (el) refs.current.set(n.key, el); else refs.current.delete(n.key); }}
                  type="button" tabIndex={tabStop === n.key ? 0 : -1} aria-pressed={on}
                  aria-label={`${n.label}, ${n.sub}${n.milli != null ? `, value ${formatMilli(n.milli)}` : ''}. Space selects, Enter opens.`}
                  onClick={() => { setActive(n.key); onSelect(n.key); }} onFocus={() => setActive(n.key)} onKeyDown={e => move(e, n)}
                  className={cn('group text-left rounded-2xl border px-3.5 py-2.5 min-h-[58px] flex flex-col justify-center gap-0.5 transition-[opacity,border-color,background-color,transform] duration-200',
                    'bg-surface hover:border-ink-3 active:scale-[.99]',
                    on ? 'border-accent ring-2 ring-accent/30 bg-accent-soft' : n.isFork ? 'border-fork/50' : 'border-line',
                    dim && 'opacity-35')}>
                  <span className="flex items-center gap-1.5 min-w-0">
                    {n.isFork && n.kind === 'method' && <GitFork size={13} className="text-fork shrink-0" aria-hidden="true" />}
                    <span className={cn('truncate font-semibold text-[14px]', n.kind !== 'run' && 'font-mono text-[13px]')}>{n.label}</span>
                    {n.milli != null && <span className="ml-auto serif tabular text-[17px] shrink-0">{formatMilli(n.milli)}</span>}
                  </span>
                  <span className="truncate text-[12px] text-ink-3 font-mono">{n.sub}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AtlasLegend() {
  return (
    <ul aria-label="Legend" className="flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] text-ink-3">
      <li className="flex items-center gap-2"><svg width="28" height="8" aria-hidden="true"><path d="M1 4 H27" stroke="var(--line-strong)" strokeWidth="1.6" /></svg>Reads from</li>
      <li className="flex items-center gap-2"><svg width="28" height="8" aria-hidden="true"><path d="M1 4 H27" stroke="var(--accent)" strokeWidth="2" /></svg>Selected path</li>
      <li className="flex items-center gap-2"><svg width="28" height="8" aria-hidden="true"><path d="M1 4 H27" stroke="var(--fork)" strokeWidth="1.6" strokeDasharray="5 5" /></svg>Fork</li>
      <li>Arrow keys move · Space selects · Enter opens</li>
    </ul>
  );
}
