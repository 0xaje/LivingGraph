import Link from 'next/link';
import {LogoMark, Wordmark} from '@/components/brand/Logo';
import {NetworkPill} from './NetworkPill';

const cols = [
  {h: 'Product', l: [['Atlas', '/atlas'], ['Records', '/records'], ['Compare', '/compare'], ['Contribute', '/contribute'], ['My workspace', '/me'], ['Receipts', '/receipts']]},
  {h: 'Build', l: [['Developers', '/developers'], ['Render API', '/developers#render-api'], ['SDK', '/developers#sdk'], ['Reproducible badge', '/developers#badge']]},
  {h: 'Trust', l: [['Methodology', '/methodology'], ['Evidence', '/evidence'], ['Network status', '/status'], ['Security', '/security']]},
  {h: 'About', l: [['About', '/about'], ['Brand kit', '/brand'], ['GitHub', 'https://github.com/0xaje/LivingGraph'], ['Terms', '/legal/terms'], ['Privacy', '/legal/privacy']]},
];

export function Footer() {
  return (
    <footer className="mt-32 border-t border-line overflow-hidden">
      <div className="container-lg pt-16 grid gap-12 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="flex flex-col gap-4 max-w-sm">
          <Link href="/" className="flex items-center gap-2.5 min-h-11" aria-label="LivingGraph home"><LogoMark /><Wordmark /></Link>
          <p className="text-[15px] text-ink-2 leading-relaxed">Every answer has a history. Ours are recorded on Gno.land.</p>
          <div className="flex items-center gap-2 text-[13px] text-ink-3">Reading <NetworkPill /></div>
        </div>
        {cols.map(col => (
          <nav key={col.h} aria-label={col.h} className="flex flex-col gap-1">
            <h2 className="eyebrow text-ink-3 mb-2">{col.h}</h2>
            {col.l.map(([label, href]) => (
              <Link key={href} href={href} className="text-[15px] text-ink-2 hover:text-ink min-h-11 sm:min-h-9 inline-flex items-center"
                {...(href.startsWith('http') ? {target: '_blank', rel: 'noopener noreferrer'} : {})}>{label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="container-lg mt-14 border-t border-line pt-6">
        <p className="text-[12.5px] text-ink-3 leading-relaxed max-w-[880px]">
          LivingGraph is independent software built on Gno.land. Gno.land and Adena are named to identify the network and wallet it uses, not to imply endorsement.
          A replay verifies computation, not the accuracy of the underlying data. Nothing here is investment, legal or scientific advice.
        </p>
      </div>
      <div aria-hidden="true" className="serif select-none text-center font-semibold leading-[.8] tracking-[-0.05em] text-transparent mt-10 -mb-[3vw] whitespace-nowrap"
        style={{fontSize: 'clamp(80px, 17.5vw, 260px)', WebkitTextStroke: '1px var(--line-strong)'}}>LivingGraph</div>
    </footer>
  );
}
