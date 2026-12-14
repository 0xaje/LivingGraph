import Link from 'next/link';
import type {ComputeMethod} from '@/lib/gno/types';
import {programTokens} from '@/lib/compute';

const words: Record<string, string> = {count: 'count the observations', sum: 'sum the observations', mean: 'mean of the observations', peak: 'peak observation',
  '+': 'add the top two', '-': 'subtract the top from the one below', '*': 'multiply the top two', '/': 'divide the one below by the top', min: 'keep the smaller', max: 'keep the larger'};

/** A bounded-stack/1 program as an instruction list, with dependency calls drawn as strands. */
export function ProgramView({method, methods, chain}: {method: ComputeMethod; methods: ComputeMethod[]; chain: string}) {
  let tokens: string[] = [];
  try { tokens = programTokens(method.program); } catch {}
  const byId = new Map(methods.map(m => [m.id, m]));
  return (
    <ol className="rounded-[20px] border border-line bg-surface overflow-hidden">
      {tokens.map((op, i) => {
        const call = op.startsWith('@') ? byId.get(op.slice(1)) : null;
        return (
          <li key={i} className="grid grid-cols-[40px_112px_1fr] items-center gap-3 px-4 py-3 border-b border-line last:border-b-0 text-[14px]">
            <span className="font-mono text-[12px] text-ink-3 tabular">{String(i + 1).padStart(2, '0')}</span>
            <code className={`font-mono text-[13px] ${op.startsWith('@') ? 'text-accent' : op.startsWith('n:') ? 'text-verified' : 'text-ink'}`}>{op}</code>
            <span className="text-ink-2">
              {call ? <>call <Link href={`/c/${chain}/${call.id}`} className="link font-mono text-ink">{call.id}</Link> · reads {call.dataset} v{call.version}</> :
                op.startsWith('n:') ? <>push the constant {op.slice(2)}</> : <>{words[op] ?? op}{['count', 'sum', 'mean', 'peak'].includes(op) ? ` of ${method.dataset} v${method.version}` : ''}</>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
