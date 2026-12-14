import {ImageResponse} from 'next/og';
import {sealGeometry, ringStyle} from './seal';
import {networkFor} from './network';

/** Drops the scheme and shortens long path segments such as transaction hashes. */
const shortURL = (url: string) => url.replace(/^https?:\/\//, '').replace(/[A-Za-z0-9+=_-]{24,}/g, m => `${m.slice(0, 8)}…${m.slice(-4)}`);

export const ogSize = {width: 1200, height: 630};

export interface OGRecord {
  eyebrow: string;
  title: string;
  number: string;
  formula: string;
  chain: string | null;
  url: string;
  datasetId: string;
  revisions: number[][];
  pinned: number | null;
  footer?: [string, string][];
}

/** The Result Record on the theme ground, with the network label and the URL. Real values only. */
export function recordImage(r: OGRecord) {
  const net = r.chain ? networkFor(r.chain) : null;
  const {rings} = sealGeometry(r.datasetId, r.revisions);
  const ink = '#17151E';
  return new ImageResponse(
    <div style={{width: '100%', height: '100%', display: 'flex', background: '#0C0D10', padding: 56, fontFamily: 'serif', position: 'relative'}}>
      <div style={{position: 'absolute', right: -220, top: -260, width: 820, height: 820, borderRadius: 999, background: 'radial-gradient(closest-side, rgba(165,148,255,.22), transparent)', display: 'flex'}} />
      <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#F2EFE8'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 30, fontWeight: 600}}>
            <svg width="40" height="40" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13.5" stroke="#F2EFE8" strokeOpacity=".35" strokeWidth="1.4" fill="none" /><circle cx="16" cy="16" r="9" stroke="#F2EFE8" strokeOpacity=".7" strokeWidth="1.4" fill="none" /><circle cx="16" cy="16" r="4.2" fill="#A594FF" /><path d="M16 16 L25.6 6.4" stroke="#F2EFE8" strokeWidth="1.4" /><circle cx="25.6" cy="6.4" r="3.2" fill="#F2EFE8" /></svg>
            LivingGraph
          </div>
          {net && <div style={{display: 'flex', alignItems: 'center', gap: 10, fontSize: 20, color: '#B4B0BD', border: '1px solid rgba(255,255,255,.14)', borderRadius: 999, padding: '8px 18px'}}>
            <div style={{width: 10, height: 10, borderRadius: 99, background: net.kind === 'mainnet' ? '#6FE3B8' : net.kind === 'testnet' ? '#F2C14E' : '#8A8694', display: 'flex'}} />
            {net.name}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}
          </div>}
        </div>
        <div style={{display: 'flex', background: '#F3F0E7', color: ink, borderRadius: 28, padding: '34px 40px', flexDirection: 'column', gap: 18, boxShadow: '0 40px 80px -30px rgba(0,0,0,.8)'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 18, letterSpacing: 3, color: '#5E5A6A', textTransform: 'uppercase'}}>
            <span>{r.eyebrow}</span>{r.pinned != null && <span>Pinned · v{r.pinned}</span>}
          </div>
          <div style={{display: 'flex', fontSize: 30, fontWeight: 700}}>{r.title}</div>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
              <div style={{display: 'flex', fontSize: 132, lineHeight: 0.9, letterSpacing: -5, fontWeight: 500}}>{r.number}</div>
              <div style={{display: 'flex', fontSize: 24, color: '#5E5A6A'}}>{r.formula}</div>
            </div>
            <svg width="190" height="190" viewBox="0 0 200 200">
              {rings.map(ring => {
                const s = ringStyle(ring, r.pinned, rings.length);
                return <path key={ring.index} d={ring.d} fill="none" stroke={s.accent ? '#5B47E0' : ink} strokeOpacity={s.accent ? 1 : s.opacity} strokeWidth={s.width} strokeDasharray={s.dashed ? '2 3' : undefined} />;
              })}
              <circle cx="100" cy="100" r="5" fill={ink} />
            </svg>
          </div>
          {r.footer && <div style={{display: 'flex', gap: 48, borderTop: '1px solid rgba(23,21,30,.12)', paddingTop: 16, fontSize: 20}}>
            {r.footer.map(([k, v]) => <div key={k} style={{display: 'flex', flexDirection: 'column', gap: 4}}><span style={{fontSize: 14, letterSpacing: 2, color: '#5E5A6A', textTransform: 'uppercase'}}>{k}</span><span>{v}</span></div>)}
          </div>}
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', color: '#8A8694', fontSize: 20}}>
          <span>{shortURL(r.url)}</span><span>The data changed. The answer remembers.</span>
        </div>
      </div>
    </div>,
    ogSize,
  );
}

export function textImage(title: string, italic: string, chain: string | null, url: string) {
  const net = chain ? networkFor(chain) : null;
  return new ImageResponse(
    <div style={{width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0C0D10', color: '#F2EFE8', padding: 72, fontFamily: 'serif'}}>
      <div style={{display: 'flex', fontSize: 30, fontWeight: 600}}>LivingGraph</div>
      <div style={{display: 'flex', flexDirection: 'column', fontSize: 96, lineHeight: 0.98, letterSpacing: -3}}>
        <span>{title}</span><span style={{color: '#A594FF', fontStyle: 'italic'}}>{italic}</span>
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', color: '#8A8694', fontSize: 22}}>
        <span>{shortURL(url)}</span><span>{net ? `${net.name}${net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}` : ''}</span>
      </div>
    </div>,
    ogSize,
  );
}
