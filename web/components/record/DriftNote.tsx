import {formatDelta, formatMilli} from '@/lib/format';

/**
 * What the same method gives on the latest revision, read live from the realm without recording.
 * The method is immutable, so any difference comes from the data.
 */
export function DriftNote({milli, version, latest, current, subject = 'the same method'}: {milli: number; version: number; latest: number; current: number; subject?: string}) {
  if (latest <= version) {
    return <p className="text-[16px] leading-relaxed">v{version} is still the latest revision, so this result is current.</p>;
  }
  const same = current === milli;
  return (
    <p className="text-[16px] leading-relaxed">
      Recorded <strong className="serif tabular text-lg">{formatMilli(milli)}</strong> on v{version}. On the latest revision, v{latest}, {subject} gives{' '}
      <strong className="serif tabular text-lg">{formatMilli(current)}</strong>{same ? '' : <> <span className="font-mono text-[13px] text-ink-2">({formatDelta(current - milli)})</span></>}.{' '}
      {same ? 'The correction did not change this result.' : 'The method did not change; the data did.'}
    </p>
  );
}
