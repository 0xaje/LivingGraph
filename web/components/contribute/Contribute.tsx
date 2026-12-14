'use client';
import Link from 'next/link';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {ArrowLeft, ArrowRight, Check, Database, FlaskConical, GitFork, Layers, Loader2, PenLine, Play, ShieldCheck, X} from 'lucide-react';
import {actionCards, prepareCall, type ActionID, type PreparedCall} from '@/lib/adena/actions';
import {WalletError} from '@/lib/adena/wallet';
import {callValues, fieldsFor, methodKind, preview as buildPreview, validate, type Ctx, type Values} from '@/lib/contribute';
import {clearDraft, loadDrafts, saveDraft, trackReceipt} from '@/lib/local';
import {networkFor} from '@/lib/network';
import {formatMilli, shortAddress} from '@/lib/format';
import {useWallet} from '@/components/site/WalletProvider';
import {RingSeal} from '@/components/brand/RingSeal';
import {ReceiptView} from '@/components/tx/ReceiptView';
import {Button, buttonClass} from '@/components/ui/Button';
import {HelpTip} from '@/components/ui/Popover';
import {Segmented} from '@/components/ui/Segmented';
import {Banner} from '@/components/ui/States';
import {Field} from './Field';
import {cn} from '@/lib/cn';

export interface ContributeProps {
  ctx: Ctx & {deployment: {chain: string; realms: {dataset: string; model: string; compute?: string}}};
  initial: {action: string; step: string; hash: string; prefill: Values};
}

type Step = 'choose' | 'prepare' | 'review' | 'sign' | 'receipt';
const steps: {id: Step; label: string}[] = [
  {id: 'choose', label: 'Choose'}, {id: 'prepare', label: 'Prepare'}, {id: 'review', label: 'Review'}, {id: 'sign', label: 'Sign'}, {id: 'receipt', label: 'Receipt'},
];
const icons: Record<ActionID, typeof Database> = {publish: Database, revise: PenLine, create: FlaskConical, compose: Layers, fork: GitFork, record: Play};
const PRIMER = 'livinggraph:primer-dismissed';
const MAINNET_OK = 'livinggraph:mainnet-confirmed';
const isAction = (a: string): a is ActionID => actionCards.some(c => c.id === a);

type SignState = {kind: 'idle'} | {kind: 'waiting'} | {kind: 'error'; message: string; code?: string};

export function Contribute({ctx, initial}: ContributeProps) {
  const router = useRouter();
  const pathname = usePathname();
  const wallet = useWallet();
  const net = networkFor(ctx.chain);
  const startAction = isAction(initial.action) ? initial.action : null;
  const [action, setAction] = useState<ActionID | null>(startAction);
  const [step, setStep] = useState<Step>(() => {
    if (initial.hash && initial.step === 'receipt') return 'receipt';
    return startAction ? 'prepare' : 'choose';
  });
  const [values, setValues] = useState<Values>(() => startAction ? defaults(startAction, initial.prefill, ctx) : {});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [primer, setPrimer] = useState(false);
  const [call, setCall] = useState<PreparedCall | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [mainnetOk, setMainnetOk] = useState(false);
  const [sign, setSign] = useState<SignState>({kind: 'idle'});
  const [hash, setHash] = useState(initial.hash);
  const [submittedAt, setSubmittedAt] = useState<number | undefined>(undefined);
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // First visit primer and mainnet confirmation are remembered in this browser only.
  useEffect(() => {
    try { setPrimer(localStorage.getItem(PRIMER) !== '1'); setMainnetOk(localStorage.getItem(MAINNET_OK) === '1'); } catch {}
  }, []);

  // Restore a saved draft for this action when nothing was prefilled from a link.
  useEffect(() => {
    if (!startAction || Object.keys(initial.prefill).length) return;
    const draft = loadDrafts().find(d => d.action === startAction);
    if (draft) { setValues(v => ({...v, ...draft.values})); setDraftNote('Draft restored from this browser'); }
  }, [startAction, initial.prefill]);

  // URL-synced step: any step can be linked and the back button works.
  const written = useRef<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams();
    if (action) p.set('action', action);
    if (step !== 'choose' && step !== 'prepare') p.set('step', step);
    if (step === 'receipt' && hash) p.set('hash', hash);
    const next = `${pathname}${p.size ? '?' + p : ''}`;
    written.current = p.toString();
    if (next !== window.location.pathname + window.location.search) router.replace(next, {scroll: false});
  }, [action, step, hash, pathname, router]);

  // A link into /contribute from this page (for example "Record a run of …" on a receipt) changes only the
  // props, not the mounted state. Start that action fresh unless the URL is the one this effect just wrote.
  const prefillKey = JSON.stringify(initial.prefill ?? {});
  const firstNavigation = useRef(true);
  useEffect(() => {
    if (firstNavigation.current) { firstNavigation.current = false; return; }
    const p = new URLSearchParams();
    if (initial.action) p.set('action', initial.action);
    if (initial.step) p.set('step', initial.step);
    if (initial.hash) p.set('hash', initial.hash);
    if (p.toString() === written.current && prefillKey === '{}') return;
    const next = isAction(initial.action) ? initial.action : null;
    pending.current = false;
    setAction(next);
    setStep(initial.hash && initial.step === 'receipt' ? 'receipt' : next ? 'prepare' : 'choose');
    setValues(next ? defaults(next, initial.prefill, ctx) : {});
    setTouched({}); setCall(null); setReviewError(null); setSign({kind: 'idle'});
    setHash(initial.hash); setSubmittedAt(undefined); setDraftNote(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.action, initial.step, initial.hash, prefillKey]);

  useEffect(() => { heading.current?.focus({preventScroll: false}); }, [step]);

  // Drafts persist per browser while preparing.
  useEffect(() => {
    if (!action || step !== 'prepare' || !Object.values(values).some(Boolean)) return;
    const t = setTimeout(() => { saveDraft({action, title: actionCards.find(c => c.id === action)!.title, values, at: Date.now()}); setDraftNote('Draft saved in this browser'); }, 500);
    return () => clearTimeout(t);
  }, [action, values, step]);

  const errors = useMemo(() => action ? validate(action, values, ctx) : {}, [action, values, ctx]);
  const pv = useMemo(() => action ? buildPreview(action, values, ctx) : null, [action, values, ctx]);
  const valid = action != null && Object.keys(errors).length === 0;
  const set = (k: string, v: string) => { setValues(x => ({...x, [k]: v})); setDraftNote(null); };
  const touch = (k: string) => setTouched(t => ({...t, [k]: true}));

  function choose(a: ActionID) {
    setAction(a); setValues(defaults(a, {}, ctx)); setTouched({}); setCall(null); setReviewError(null); setSign({kind: 'idle'});
    const draft = loadDrafts().find(d => d.action === a);
    if (draft) { setValues(v => ({...v, ...draft.values})); setDraftNote('Draft restored from this browser'); } else setDraftNote(null);
    setStep('prepare');
  }

  const review = useCallback(async () => {
    if (!action) return;
    setTouched(Object.fromEntries(fieldsFor[action].map(f => [f, true])));
    if (!valid) return;
    setReviewError(null);
    // Re-read the account without prompting; a changed account forces a new review.
    const account = wallet.status === 'connected' ? await wallet.refresh() : null;
    if (!account) { setCall(null); setStep('review'); return; }
    try {
      setCall(prepareCall(action, callValues(action, values, ctx), ctx.deployment, account));
    } catch (e) { setCall(null); setReviewError((e as Error).message); }
    setStep('review');
  }, [action, valid, wallet, values, ctx]);

  // Connecting from the review step prepares the call as soon as the account arrives.
  useEffect(() => {
    if (step === 'review' && !call && wallet.status === 'connected' && wallet.account && action && valid) {
      try { setCall(prepareCall(action, callValues(action, values, ctx), ctx.deployment, wallet.account)); setReviewError(null); }
      catch (e) { setReviewError((e as Error).message); }
    }
  }, [step, call, wallet.status, wallet.account, action, valid, values, ctx]);

  async function signNow() {
    if (!call || pending.current) return;
    pending.current = true;
    setSign({kind: 'waiting'}); setStep('sign');
    try {
      const h = await wallet.wallet().sign(call, ctx.deployment);
      const at = Date.now();
      trackReceipt({hash: h, chain: call.chain, label: call.label + labelSuffix(call), status: 'submitted', at});
      clearDraft(call.actionID);
      setHash(h); setSubmittedAt(at); setSign({kind: 'idle'}); setStep('receipt');
    } catch (e) {
      const err = e as WalletError;
      if (err.code === 'account-changed' || err.code === 'deployment-changed' || err.code === 'wrong-network') {
        setCall(null); setReviewError(err.message); setSign({kind: 'idle'}); setStep('review'); void wallet.refresh();
      } else {
        setSign({kind: 'error', message: err.message ?? 'Adena did not complete the request.', code: err.code});
      }
    } finally {
      pending.current = false;
    }
  }

  const ownerBlocked = action === 'revise' && call && ctx.datasets.find(d => d.id === values.id)?.owner !== call.caller;
  const mainnet = net.kind === 'mainnet';
  const current = steps.findIndex(s => s.id === step);

  return (
    <div className="flex flex-col gap-8">
      <ol aria-label="Steps" className="flex flex-wrap items-center gap-2">
        {steps.map((s, i) => {
          const done = i < current;
          return (
            <li key={s.id} className="flex items-center gap-2" aria-current={i === current ? 'step' : undefined}>
              <span className={cn('h-9 pl-1.5 pr-3.5 rounded-full border inline-flex items-center gap-2 text-[13.5px] font-semibold',
                i === current ? 'border-accent text-accent bg-accent-soft' : done ? 'border-verified/40 text-verified' : 'border-line text-ink-3')}>
                <span className={cn('size-6 rounded-full grid place-items-center text-[11px] font-mono', i === current ? 'bg-accent text-accent-ink' : done ? 'bg-verified-soft' : 'bg-surface-2')}>
                  {done ? <Check size={13} aria-hidden="true" /> : i + 1}</span>
                {s.label}<span className="sr-only">{done ? ', done' : i === current ? ', current' : ''}</span>
              </span>
              {i < steps.length - 1 && <span aria-hidden="true" className={cn('w-5 h-px', done ? 'bg-verified/50' : 'bg-line-strong')} />}
            </li>
          );
        })}
      </ol>

      {step === 'choose' && (
        <section aria-labelledby="choose-h" className="flex flex-col gap-6">
          <h2 id="choose-h" ref={heading} tabIndex={-1} className="serif text-[32px] font-medium tracking-[-0.02em] outline-none">What would you like to put on chain?</h2>
          {primer && (
            <div className="rounded-[22px] border border-accent/30 bg-accent-soft p-5 sm:p-6 flex gap-4 items-start">
              <ul className="flex flex-col gap-1.5 text-[15px] leading-relaxed flex-1">
                <li><strong>A revision</strong> is one immutable version of a dataset. Corrections append; nothing is overwritten.</li>
                <li><strong>A method</strong> says how to summarise a dataset: mean, peak, or a small composed program.</li>
                <li><strong>A run</strong> applies a method to one pinned revision and keeps the result, forever replayable.</li>
              </ul>
              <button type="button" onClick={() => { setPrimer(false); try { localStorage.setItem(PRIMER, '1'); } catch {} }} aria-label="Dismiss the primer"
                className="size-11 -mr-2 -mt-2 grid place-items-center rounded-full text-ink-3 hover:text-ink shrink-0"><X size={18} aria-hidden="true" /></button>
            </div>
          )}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {actionCards.map(c => {
              const Icon = icons[c.id];
              const unavailable = (c.id === 'compose' && !ctx.deployment.realms.compute) || (c.id !== 'publish' && c.id !== 'compose' && ctx.datasets.length === 0);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => choose(c.id)} disabled={unavailable}
                    className="group w-full h-full text-left rounded-[22px] border border-line bg-surface p-6 flex flex-col gap-3 transition-[border-color,transform] duration-150 hover:border-accent hover:-translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none">
                    <span className={cn('size-11 rounded-2xl grid place-items-center', c.id === 'fork' ? 'bg-fork-soft text-fork' : 'bg-accent-soft text-accent')}><Icon size={20} aria-hidden="true" /></span>
                    <span className="font-semibold text-[18px]">{c.title}</span>
                    <span className="text-[14.5px] text-ink-2 leading-relaxed flex-1">{c.body}</span>
                    <span className="flex items-center justify-between text-[12.5px]">
                      <span className="font-mono uppercase tracking-[.1em] text-ink-3">{unavailable ? 'Not available yet' : c.who}</span>
                      <ArrowRight size={17} className="text-ink-3 group-hover:text-accent group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-[13.5px] text-ink-3">Reading, comparing and replaying never need a wallet. Adena is asked only when you choose to sign.</p>
        </section>
      )}

      {step === 'prepare' && action && pv && (
        <section aria-labelledby="prepare-h" className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start">
          <form className="flex flex-col gap-5" noValidate onSubmit={e => { e.preventDefault(); void review(); }}>
            <div className="flex flex-col gap-1">
              <button type="button" onClick={() => setStep('choose')} className="self-start text-[13.5px] text-ink-3 hover:text-ink inline-flex items-center gap-1 min-h-11"><ArrowLeft size={15} aria-hidden="true" />All actions</button>
              <h2 id="prepare-h" ref={heading} tabIndex={-1} className="serif text-[32px] font-medium tracking-[-0.02em] outline-none">{actionCards.find(c => c.id === action)!.title}</h2>
              <p className="text-[14.5px] text-ink-2">Checked live against {net.name} at block {ctx.height.toLocaleString('en-US')}. The realm checks again when you sign.</p>
            </div>
            <Form action={action} values={values} errors={errors} touched={touched} set={set} touch={touch} ctx={ctx} />
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" size="lg" disabled={!valid} aria-disabled={!valid}>Review<ArrowRight size={17} aria-hidden="true" /></Button>
              <span role="status" className="text-[13px] text-ink-3">{draftNote}</span>
            </div>
            {!valid && Object.keys(touched).length > 0 && <p className="text-[13px] text-ink-3">Fix the highlighted fields to continue.</p>}
          </form>
          <PreviewPanel pv={pv} chain={ctx.chain} />
        </section>
      )}

      {step === 'review' && action && (
        <section aria-labelledby="review-h" className="flex flex-col gap-6 max-w-[860px]">
          <h2 id="review-h" ref={heading} tabIndex={-1} className="serif text-[32px] font-medium tracking-[-0.02em] outline-none">Exactly what Adena will sign</h2>
          {wallet.status !== 'connected' || !wallet.account ? (
            <div className="rounded-[22px] border border-line bg-surface p-6 flex flex-col gap-4">
              <p className="text-[15.5px]">Connect Adena to fill in the signer. Nothing is signed until you press Sign and approve in Adena.</p>
              {wallet.status === 'wrong-network' && <Banner>Adena is on {wallet.walletChain ?? 'another network'}; this site reads {ctx.chain}. Switch network in Adena, then connect again.</Banner>}
              <div className="flex gap-2"><Button size="md" onClick={wallet.openSheet}>Connect Adena</Button><Button variant="ghost" size="md" onClick={() => setStep('prepare')}>Edit</Button></div>
            </div>
          ) : reviewError ? (
            <div className="flex flex-col gap-4"><Banner tone="danger">{reviewError}</Banner><div className="flex gap-2"><Button variant="secondary" onClick={() => setStep('prepare')}>Edit</Button><Button onClick={() => void review()}>Review again</Button></div></div>
          ) : call ? (
            <>
              <div className="rounded-[22px] border border-line overflow-hidden">
                <table className="w-full text-[14px]">
                  <caption className="sr-only">The transaction, line by line, with what was verified.</caption>
                  <tbody className="divide-y divide-line">
                    <Row label="Network" ok={wallet.account.chainId === ctx.chain} note={wallet.account.chainId === ctx.chain ? 'Adena is on the same network' : 'Adena is on another network'}>{net.name} <span className="font-mono text-ink-3">· {ctx.chain}</span></Row>
                    <Row label="Realm" ok={call.realm === ctx.deployment.realms[call.realmKey]} note="Matches the live deployment"><span className="font-mono">{call.realm}</span></Row>
                    <Row label="Function" ok note="One call, no other messages"><span className="font-mono">{call.signature}</span></Row>
                    <Row label="Arguments" ok note="Validated against the realm rules">
                      <ol className="flex flex-col gap-1 font-mono text-[13px]">
                        {call.args.map((a, i) => <li key={i} className="break-all"><span className="text-ink-3">{argName(call.signature, i)} = </span>{a === '' ? '""' : a}</li>)}
                      </ol>
                    </Row>
                    <Row label="Signer" ok={!ownerBlocked} note={action === 'revise' ? (ownerBlocked ? 'This account is not the dataset owner' : 'This account owns the dataset') : 'Your connected account'}>
                      <span className="font-mono break-all">{call.caller}</span>
                    </Row>
                    <Row label="Sends" ok note="No coins are attached">0 GNOT</Row>
                    <Row label="Fees" note="LivingGraph never sets or pays gas">Estimated and shown by Adena before you approve</Row>
                    <Row label="Becomes public" note="On chain, readable by anyone">Yes. It cannot be edited or deleted afterwards.</Row>
                  </tbody>
                </table>
              </div>
              {ownerBlocked && <Banner tone="danger">Only the owner of {values.id} can revise it. Switch to the owner account in Adena, or publish a new dataset.</Banner>}
              {mainnet && !mainnetOk && (
                <label className="flex gap-3 items-start rounded-2xl border border-warning/40 bg-warning-soft p-4 text-[14.5px]">
                  <input type="checkbox" className="mt-1 size-4" onChange={e => { setMainnetOk(e.target.checked); try { if (e.target.checked) localStorage.setItem(MAINNET_OK, '1'); } catch {} }} />
                  <span>This is {ctx.chain}. GNOT is spent on gas and storage. I understand this transaction is real and permanent.</span>
                </label>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="lg" onClick={() => setStep('prepare')}><ArrowLeft size={17} aria-hidden="true" />Edit</Button>
                <Button size="lg" onClick={() => void signNow()} disabled={Boolean(ownerBlocked) || (mainnet && !mainnetOk) || pending.current}><ShieldCheck size={18} aria-hidden="true" />Sign in Adena</Button>
              </div>
            </>
          ) : <div role="status" className="flex items-center gap-2 text-ink-2"><Loader2 size={18} className="spin" aria-hidden="true" />Preparing the call…</div>}
        </section>
      )}

      {step === 'sign' && (
        <section aria-labelledby="sign-h" className="flex flex-col items-center text-center gap-5 py-10 max-w-[560px] mx-auto">
          {sign.kind === 'waiting' ? (
            <>
              <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" className="spin [animation-duration:2.4s]">
                <circle cx="48" cy="48" r="40" fill="none" stroke="var(--line-strong)" strokeWidth="2" />
                <circle cx="48" cy="48" r="40" fill="none" stroke="var(--accent)" strokeWidth="3" strokeDasharray="60 200" strokeLinecap="round" />
              </svg>
              <h2 id="sign-h" ref={heading} tabIndex={-1} className="serif text-[32px] font-medium tracking-[-0.02em] outline-none">Waiting for Adena</h2>
              <p role="status" className="text-[16px] text-ink-2">Approve the request in Adena. Nothing is sent until you do.</p>
              <Button variant="ghost" onClick={() => { setSign({kind: 'error', message: 'Request left open in Adena. Close or reject it there; if you approve it later, its receipt appears under Receipts.', code: 'cancelled'}); }}>Cancel request</Button>
            </>
          ) : sign.kind === 'error' ? (
            <>
              <h2 id="sign-h" ref={heading} tabIndex={-1} className="serif text-[32px] font-medium tracking-[-0.02em] outline-none">{sign.code === 'rejected' ? 'Declined in Adena' : sign.code === 'cancelled' ? 'Request cancelled here' : 'Not sent'}</h2>
              <p role="alert" className="text-[16px] text-ink-2">{sign.message}</p>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => { setSign({kind: 'idle'}); setStep('review'); }}>Back to review</Button>
                <Link href="/receipts" className={buttonClass('ghost', 'md')}>Receipts</Link>
              </div>
            </>
          ) : null}
        </section>
      )}

      {step === 'receipt' && hash && (
        <section aria-labelledby="receipt-h" className="max-w-[860px] flex flex-col gap-4">
          <h2 id="receipt-h" ref={heading} tabIndex={-1} className="sr-only outline-none">Receipt</h2>
          <ReceiptView chain={ctx.chain} hash={hash} submittedAt={submittedAt} compact />
          <button type="button" onClick={() => { setHash(''); setAction(null); setValues({}); setStep('choose'); router.refresh(); }} className="self-start text-[14px] font-semibold text-accent min-h-11">Start another contribution</button>
        </section>
      )}
    </div>
  );
}

function Row({label, ok, note, children}: {label: string; ok?: boolean; note: string; children: React.ReactNode}) {
  return (
    <tr className="align-top">
      <th scope="row" className="text-left font-semibold text-ink-2 text-[13px] px-5 py-3.5 w-[150px] whitespace-nowrap">{label}</th>
      <td className="px-5 py-3.5">{children}<span className="block text-[12.5px] text-ink-3 mt-0.5">{note}</span></td>
      <td className="px-5 py-3.5 w-12 text-right">
        {ok === true && <Check size={18} className="text-verified inline" aria-label="Verified" />}
        {ok === false && <X size={18} className="text-danger inline" aria-label="Not verified" />}
      </td>
    </tr>
  );
}

function argName(signature: string, i: number) {
  return signature.slice(signature.indexOf('(') + 1, -1).split(',').map(s => s.trim())[i] ?? `arg${i + 1}`;
}

function labelSuffix(call: PreparedCall) {
  return call.args[0] ? ` · ${call.args[0]}` : '';
}

function defaults(a: ActionID, prefill: Values, ctx: Ctx): Values {
  const pick = (k: string) => prefill[k] ?? '';
  const ds = ctx.datasets.find(d => d.id === (pick('dataset') || ctx.datasets[0]?.id));
  switch (a) {
    case 'publish': return {id: '', series: '', unit: '', source: '', license: ''};
    case 'revise': {
      const d = ctx.datasets.find(x => x.id === pick('dataset')) ?? ctx.datasets[0];
      return {id: d?.id ?? '', expected: d ? String(d.latest) : '', series: '', unit: '', source: '', license: ''};
    }
    case 'create': return {dataset: ds?.id ?? '', id: '', algorithm: 'mean'};
    case 'compose': return {dataset: ds?.id ?? '', version: pick('version') || String(ds?.latest ?? 1), id: '', program: 'mean'};
    case 'fork': {
      const parent = pick('parent') || ctx.models[0]?.id || '';
      const cm = ctx.computeMethods.find(m => m.id === parent);
      const model = ctx.models.find(m => m.id === parent);
      return {parent, id: '', algorithm: model ? (model.algorithm === 'mean' ? 'peak' : 'mean') : 'mean', program: cm?.program ?? ''};
    }
    case 'record': {
      const id = pick('method') || ctx.models[0]?.id || ctx.computeMethods[0]?.id || '';
      const m = ctx.models.find(x => x.id === id);
      const d = m ? ctx.datasets.find(x => x.id === m.dataset) : null;
      const version = pick('version') && d && Number(pick('version')) <= d.latest ? pick('version') : String(d?.latest ?? '');
      return {id, version};
    }
  }
}

function Form({action, values, errors, touched, set, touch, ctx}:
  {action: ActionID; values: Values; errors: Partial<Record<string, string>>; touched: Record<string, boolean>; set: (k: string, v: string) => void; touch: (k: string) => void; ctx: Ctx}) {
  const text = (k: string, label: string, hint: string, extra?: {placeholder?: string; mono?: boolean; help?: React.ReactNode}) => (
    <Field id={`f-${k}`} label={label} hint={hint} error={errors[k]} touched={touched[k]} help={extra?.help}>
      {p => <input {...p} value={values[k] ?? ''} onChange={e => set(k, e.target.value)} onBlur={() => touch(k)} placeholder={extra?.placeholder}
        autoComplete="off" spellCheck={false} className={cn(p.className, 'h-12', extra?.mono && 'font-mono')} />}
    </Field>
  );
  const select = (k: string, label: string, hint: string, options: {value: string; label: string}[], onChange?: (v: string) => void, help?: React.ReactNode) => (
    <Field id={`f-${k}`} label={label} hint={hint} error={errors[k]} touched={touched[k]} help={help}>
      {p => <select {...p} value={values[k] ?? ''} onChange={e => { set(k, e.target.value); onChange?.(e.target.value); touch(k); }} className={cn(p.className, 'h-12')}>
        {!options.some(o => o.value === values[k]) && <option value="">Choose…</option>}
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>}
    </Field>
  );
  const series = () => {
    const count = (values.series ?? '').split(/[\s,]+/).filter(Boolean).length;
    return (
      <Field id="f-series" label="Observations" hint={`${count} of 120 values · up to three decimal places, within ±1,000,000, separated by commas or spaces`} error={errors.series} touched={touched.series || count > 0}>
        {p => <textarea {...p} rows={3} value={values.series ?? ''} onChange={e => set('series', e.target.value)} onBlur={() => touch('series')} placeholder="12, 18, 30"
          spellCheck={false} className={cn(p.className, 'py-3 font-mono min-h-[96px]')} />}
      </Field>
    );
  };
  const docs = () => (
    <fieldset className="flex flex-col gap-4 rounded-2xl border border-line p-4">
      <legend className="px-1.5 text-[13px] font-semibold text-ink-2">Documentation <span className="font-normal text-ink-3">· recommended; all three or none</span></legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {text('unit', 'Unit', 'For example mm, or 1 for dimensionless', {placeholder: 'mm', mono: true})}
        {text('license', 'License', 'For example CC-BY-4.0', {placeholder: 'CC-BY-4.0', mono: true})}
      </div>
      {text('source', 'Source', 'An https://, ipfs:// or doi: reference', {placeholder: 'https://', mono: true})}
    </fieldset>
  );
  const datasetOptions = ctx.datasets.map(d => ({value: d.id, label: `${d.id} · v${d.latest}`}));
  const versionsOf = (id: string) => { const d = ctx.datasets.find(x => x.id === id); return d ? Array.from({length: d.latest}, (_, i) => ({value: String(d.latest - i), label: `v${d.latest - i}${i === 0 ? ' · latest' : ''}`})) : []; };

  switch (action) {
    case 'publish':
      return <>{text('id', 'Dataset ID', '1–40 lowercase letters, digits or hyphens. Permanent.', {placeholder: 'rainfall', mono: true})}{series()}{docs()}</>;
    case 'revise': {
      const d = ctx.datasets.find(x => x.id === values.id);
      return <>
        {select('id', 'Dataset', 'Only the owner can revise.', ctx.datasets.map(x => ({value: x.id, label: `${x.id} · owned by ${shortAddress(x.owner)}`})),
          v => { const n = ctx.datasets.find(x => x.id === v); set('expected', n ? String(n.latest) : ''); })}
        <Field id="f-expected" label="Expected version" hint={d ? `Read from chain at block ${ctx.height}: ${d.id} is at v${d.latest}. If someone publishes first, the realm refuses this and nothing changes.` : 'Choose a dataset first.'}
          error={errors.expected} touched help={<HelpTip term="Expected version">The version you believe is current. The realm accepts the revision only if it still is, so two people can never overwrite each other.</HelpTip>}>
          {p => <input {...p} readOnly value={values.expected ?? ''} className={cn(p.className, 'h-12 font-mono bg-surface-2')} />}
        </Field>
        {series()}{docs()}
      </>;
    }
    case 'create':
      return <>
        {select('dataset', 'Dataset', 'The dataset this method reads.', datasetOptions)}
        {text('id', 'Method ID', '1–40 lowercase letters, digits or hyphens. Permanent.', {placeholder: `${values.dataset || 'rainfall'}-${values.algorithm || 'mean'}`, mono: true})}
        <div className="flex flex-col gap-2"><span className="text-[14px] font-semibold">Algorithm</span>
          <Segmented label="Algorithm" layoutId="create-algo" value={(values.algorithm || 'mean') as 'mean' | 'peak'} onChange={v => set('algorithm', v)}
            options={[{value: 'mean', label: 'Mean', sub: 'Sum ÷ count, truncated'}, {value: 'peak', label: 'Peak', sub: 'The largest value'}]} size="card" />
        </div>
      </>;
    case 'compose':
      return <>
        {select('dataset', 'Dataset', 'The dataset the program reads.', datasetOptions, v => set('version', String(ctx.datasets.find(x => x.id === v)?.latest ?? 1)))}
        {select('version', 'Pinned revision', 'A composed method is pinned to one revision, forever.', versionsOf(values.dataset), undefined,
          <HelpTip term="Revision">An immutable version of a dataset. Corrections append a new revision; older ones stay readable forever.</HelpTip>)}
        {text('id', 'Method ID', '1–40 lowercase letters, digits or hyphens. Permanent.', {placeholder: 'change-in-mean', mono: true})}
        <ProgramField values={values} errors={errors} touched={touched} set={set} touch={touch} ctx={ctx} />
      </>;
    case 'fork': {
      const kind = methodKind(ctx, values.parent);
      return <>
        {select('parent', 'Parent method', 'Your fork names it as its parent. The parent is not changed.', [
          ...ctx.models.map(m => ({value: m.id, label: `${m.id} · ${m.algorithm} of ${m.dataset}`})),
          ...ctx.computeMethods.map(m => ({value: m.id, label: `${m.id} · composed, ${m.dataset} v${m.version}`})),
        ], v => { const cm = ctx.computeMethods.find(m => m.id === v); if (cm) set('program', cm.program); }, <HelpTip term="Fork">A fork is a new method that names the method it came from. The parent and its runs are unchanged.</HelpTip>)}
        {text('id', 'New method ID', '1–40 lowercase letters, digits or hyphens. Permanent.', {placeholder: `${values.parent || 'method'}-fork`, mono: true})}
        {kind === 'model' && <div className="flex flex-col gap-2"><span className="text-[14px] font-semibold">Algorithm</span>
          <Segmented label="Algorithm" layoutId="fork-algo" value={(values.algorithm || 'mean') as 'mean' | 'peak'} onChange={v => set('algorithm', v)}
            options={[{value: 'mean', label: 'Mean', sub: 'Sum ÷ count, truncated'}, {value: 'peak', label: 'Peak', sub: 'The largest value', tone: 'fork'}]} size="card" /></div>}
        {kind === 'compute' && <ProgramField values={values} errors={errors} touched={touched} set={set} touch={touch} ctx={ctx} />}
      </>;
    }
    case 'record': {
      const kind = methodKind(ctx, values.id);
      const m = ctx.models.find(x => x.id === values.id);
      const cm = ctx.computeMethods.find(x => x.id === values.id);
      return <>
        {select('id', 'Method', 'The method to run.', [
          ...ctx.models.map(x => ({value: x.id, label: `${x.id} · ${x.algorithm} of ${x.dataset}`})),
          ...ctx.computeMethods.map(x => ({value: x.id, label: `${x.id} · composed, ${x.dataset} v${x.version}`})),
        ], v => { const mm = ctx.models.find(x => x.id === v); const d = mm && ctx.datasets.find(x => x.id === mm.dataset); set('version', d ? String(d.latest) : ''); })}
        {kind === 'model' && m && select('version', 'Revision to read', 'The run is pinned to this revision forever.', versionsOf(m.dataset), undefined,
          <HelpTip term="Revision">An immutable version of a dataset. Corrections append a new revision; older ones stay readable forever.</HelpTip>)}
        {kind === 'compute' && cm && <p className="text-[14px] text-ink-2 rounded-2xl bg-surface-2 p-4">Composed methods are pinned when published: this run reads {cm.dataset} v{cm.version} and every dependency’s own pinned revision.</p>}
      </>;
    }
  }
}

function ProgramField({values, errors, touched, set, touch, ctx}:
  {values: Values; errors: Partial<Record<string, string>>; touched: Record<string, boolean>; set: (k: string, v: string) => void; touch: (k: string) => void; ctx: Ctx}) {
  const tokens = ['count', 'sum', 'mean', 'peak', '+', '-', '*', '/', 'min', 'max', 'n:2'];
  const add = (t: string) => set('program', values.program ? `${values.program},${t}` : t);
  return (
    <div className="flex flex-col gap-2.5">
      <Field id="f-program" label="Program" hint="Comma-separated, evaluated on a stack: up to 24 instructions, work budget 96, depth 4. Units are checked." error={errors.program} touched={touched.program || Boolean(values.program)}>
        {p => <input {...p} value={values.program ?? ''} onChange={e => set('program', e.target.value)} onBlur={() => touch('program')} spellCheck={false} autoComplete="off"
          placeholder="mean,@initial-mean,-" className={cn(p.className, 'h-12 font-mono')} />}
      </Field>
      <div role="group" aria-label="Insert an instruction" className="flex flex-wrap gap-1.5">
        {tokens.map(t => <button key={t} type="button" onClick={() => add(t)} className="h-9 px-3 rounded-full border border-line-strong font-mono text-[12.5px] hover:border-accent hover:text-accent">{t}</button>)}
        {ctx.computeMethods.slice(0, 6).map(m => <button key={m.id} type="button" onClick={() => add('@' + m.id)} className="h-9 px-3 rounded-full border border-accent/40 text-accent font-mono text-[12.5px] hover:bg-accent-soft">@{m.id}</button>)}
      </div>
    </div>
  );
}

function PreviewPanel({pv, chain}: {pv: ReturnType<typeof buildPreview>; chain: string}) {
  return (
    <aside aria-label="Preview" className="lg:sticky lg:top-24 rounded-[24px] border border-line bg-surface p-6 flex flex-col gap-5">
      <span className="eyebrow text-ink-3">Preview · nothing is sent yet</span>
      <div className="flex items-center gap-5">
        {pv.seal ? <RingSeal datasetId={pv.seal.dataset} revisions={pv.seal.revisions} pinned={pv.seal.pinned} size={132} tone="page"
          title={pv.seal.added ? 'Seal with the new revision as the pinned ring' : undefined} className="shrink-0" /> :
          <svg width="132" height="132" viewBox="0 0 88 88" aria-hidden="true" className="shrink-0"><circle cx="44" cy="44" r="36" fill="none" stroke="var(--ink-3)" strokeDasharray="4 6" /></svg>}
        <div className="flex flex-col gap-1 min-w-0">
          {pv.value ? <>
            <span className="text-[12.5px] text-ink-3">{pv.value.method} on {pv.value.dataset} v{pv.value.version}</span>
            <span className="serif tabular text-[48px] leading-none tracking-[-0.03em]">{formatMilli(pv.value.milli)}</span>
            <span className="text-[12.5px] text-warning font-mono uppercase tracking-[.08em]">Preview · not recorded</span>
          </> : pv.valueError ? <p className="text-[14px] text-danger">{pv.valueError}</p>
            : pv.seal?.added ? <p className="text-[14.5px] text-ink-2">The accent ring is the revision you are about to add.</p>
            : <p className="text-[14.5px] text-ink-2">Fill in the form to see the result.</p>}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="text-[13px] font-semibold text-accent">Changes</h3>
          <ul className="flex flex-col gap-1.5 text-[14px] leading-relaxed">{pv.changes.map(c => <li key={c} className="flex gap-2"><span aria-hidden="true" className="text-accent">+</span>{c}</li>)}</ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-[13px] font-semibold text-ink-2">Does not change</h3>
          <ul className="flex flex-col gap-1.5 text-[14px] leading-relaxed text-ink-2">{pv.unchanged.map(c => <li key={c} className="flex gap-2"><span aria-hidden="true">=</span>{c}</li>)}</ul>
        </div>
      </div>
      <p className="text-[12px] text-ink-3">Computed in your browser with the realm’s integer arithmetic, from values read on {networkFor(chain).name}.</p>
    </aside>
  );
}
