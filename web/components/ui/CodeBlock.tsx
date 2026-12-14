import {codeToHtml} from 'shiki';
import {CopyButton} from './CopyButton';
import {CodeTabs} from './CodeTabs';

// A shiki theme built from LivingGraph tokens, so code reads in both themes.
const theme = {
  name: 'livinggraph', type: 'dark' as const,
  colors: {'editor.background': '#00000000', 'editor.foreground': 'var(--ink)'},
  tokenColors: [
    {scope: ['comment', 'punctuation.definition.comment'], settings: {foreground: 'var(--ink-3)', fontStyle: 'italic'}},
    {scope: ['string', 'string.quoted', 'constant.numeric', 'constant.language'], settings: {foreground: 'var(--verified)'}},
    {scope: ['keyword', 'storage', 'storage.type', 'keyword.control', 'keyword.operator.new'], settings: {foreground: 'var(--accent)'}},
    {scope: ['entity.name.function', 'support.function', 'meta.function-call'], settings: {foreground: 'var(--ink)'}},
    {scope: ['variable', 'variable.other', 'meta.object-literal.key'], settings: {foreground: 'var(--ink-2)'}},
  ],
};

export async function highlight(code: string, lang: string) {
  return codeToHtml(code, {lang, theme: theme as never});
}

export async function CodeBlock({code, lang = 'ts', filename, className}: {code: string; lang?: string; filename?: string; className?: string}) {
  const html = await highlight(code.trim(), lang);
  return (
    <figure className={`rounded-[18px] border border-line bg-surface overflow-hidden ${className ?? ''}`}>
      <figcaption className="flex items-center justify-between gap-3 border-b border-line pl-5 pr-2 h-12">
        <span className="font-mono text-[12px] text-ink-3">{filename ?? lang}</span>
        <CopyButton value={code.trim()} label={`Copy ${filename ?? 'code'}`} />
      </figcaption>
      <div tabIndex={0} role="region" aria-label={filename ?? `${lang} code`} className="scrollbox px-5 py-4 font-mono text-[13px] leading-[1.75] [&_pre]:!bg-transparent" dangerouslySetInnerHTML={{__html: html}} />
    </figure>
  );
}

export async function CodeGroup({items}: {items: {label: string; code: string; lang: string}[]}) {
  const rendered = await Promise.all(items.map(async i => ({...i, html: await highlight(i.code.trim(), i.lang)})));
  return <CodeTabs items={rendered.map(r => ({label: r.label, html: r.html, code: r.code.trim()}))} />;
}
