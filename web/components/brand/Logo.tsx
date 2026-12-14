import {cn} from '@/lib/cn';

/** Two growth rings around a violet core; one edge runs out to a node. */
export function LogoMark({size = 28, variant = 'default', className}: {size?: number; variant?: 'default' | 'on-violet' | 'mono-ink' | 'mono-paper'; className?: string}) {
  const ink = variant === 'mono-ink' ? '#15131C' : variant === 'mono-paper' ? '#F2EFE8' : variant === 'on-violet' ? '#FFFFFF' : 'currentColor';
  const core = variant === 'on-violet' ? '#F2B55A' : variant === 'mono-ink' ? '#15131C' : variant === 'mono-paper' ? '#F2EFE8' : 'var(--accent)';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="13.5" stroke={ink} strokeOpacity=".35" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="9" stroke={ink} strokeOpacity=".7" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="4.2" fill={core} />
      <path d="M16 16 L25.6 6.4" stroke={ink} strokeWidth="1.4" />
      <circle cx="25.6" cy="6.4" r="3.2" fill={ink} />
    </svg>
  );
}

export function Wordmark({className, size = 22}: {className?: string; size?: number}) {
  return <span className={cn('serif font-semibold tracking-[-0.02em]', className)} style={{fontSize: size}}>LivingGraph</span>;
}
