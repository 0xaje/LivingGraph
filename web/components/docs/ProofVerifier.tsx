'use client';
import {useState} from 'react';
import {Check, FileUp, X} from 'lucide-react';
import {verifyProof, type VerifiedProof} from '@/lib/proof';
import {formatMilli} from '@/lib/format';

type State = {kind: 'idle'} | {kind: 'busy'} | {kind: 'ok'; result: VerifiedProof; name: string} | {kind: 'fail'; error: string; name: string};

/** Verifies a downloaded proof file locally. The file never leaves the browser. */
export function ProofVerifier() {
  const [state, setState] = useState<State>({kind: 'idle'});
  const [over, setOver] = useState(false);
  async function check(file: File | undefined) {
    if (!file) return;
    if (file.size > 2_000_000) { setState({kind: 'fail', error: 'That file is larger than any LivingGraph proof.', name: file.name}); return; }
    setState({kind: 'busy'});
    try {
      const proof = JSON.parse(await file.text());
      setState({kind: 'ok', result: await verifyProof(proof), name: file.name});
    } catch (e) {
      setState({kind: 'fail', error: e instanceof SyntaxError ? 'The file is not valid JSON.' : (e as Error).message, name: file.name});
    }
  }
  return (
    <div className="flex flex-col gap-4">
      <label onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); void check(e.dataTransfer.files[0]); }}
        className={`rounded-[22px] border-2 border-dashed p-8 flex flex-col items-center gap-3 text-center cursor-pointer transition-colors ${over ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-ink-3'}`}>
        <FileUp size={26} className="text-accent" aria-hidden="true" />
        <span className="font-semibold text-ink">Drop a proof file, or choose one</span>
        <span className="text-[13.5px] text-ink-3">Checked here with Web Crypto. Nothing is uploaded.</span>
        <input type="file" accept="application/json,.json" className="sr-only" onChange={e => void check(e.target.files?.[0])} />
      </label>
      <div role="status" aria-live="polite">
        {state.kind === 'busy' && <p className="text-ink-2">Verifying…</p>}
        {state.kind === 'ok' && (
          <div className="rounded-[20px] border border-verified/40 bg-verified-soft p-5 flex flex-col gap-2">
            <p className="font-semibold text-verified flex items-center gap-2"><Check size={18} aria-hidden="true" />{state.name}: run {state.result.run} {state.result.chainReplayOnly
              ? <>reproduced {formatMilli(state.result.milli)} on the {state.result.chain} chain replay</> : <>reproduces {formatMilli(state.result.milli)} on {state.result.chain}</>}</p>
            {state.result.chainReplayOnly && <p className="text-[14px] text-ink-2">Chain replay only: this run calls {state.result.chainReplayOnly.map(o => 'x:' + o).join(', ')}, an operator written in Gno. This browser checked the inputs, hashes and operator source digests, not the arithmetic.</p>}
            <ul className="flex flex-col gap-1 text-[14px] text-ink-2">{state.result.checks.map(c => <li key={c}>✓ {c}</li>)}</ul>
          </div>
        )}
        {state.kind === 'fail' && (
          <p className="rounded-[20px] border border-danger/40 bg-danger-soft p-5 font-semibold text-danger flex gap-2"><X size={18} className="shrink-0 mt-0.5" aria-hidden="true" />{state.name}: {state.error}</p>
        )}
      </div>
    </div>
  );
}
