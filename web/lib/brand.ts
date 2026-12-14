// Brand kit assets as plain SVG strings, served by /brand-assets/[file] for download.
const mark = (ink: string, core: string, bg?: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 32 32" fill="none">${bg ? `<rect width="32" height="32" rx="7" fill="${bg}"/>` : ''}
  <circle cx="16" cy="16" r="13.5" stroke="${ink}" stroke-opacity=".35" stroke-width="1.4"/>
  <circle cx="16" cy="16" r="9" stroke="${ink}" stroke-opacity=".7" stroke-width="1.4"/>
  <circle cx="16" cy="16" r="4.2" fill="${core}"/>
  <path d="M16 16 L25.6 6.4" stroke="${ink}" stroke-width="1.4"/>
  <circle cx="25.6" cy="6.4" r="3.2" fill="${ink}"/>
</svg>
`;

export const brandAssets: Record<string, {label: string; svg: string; preview: string}> = {
  'livinggraph-mark-dark.svg': {label: 'Mark on dark', svg: mark('#F2EFE8', '#A594FF', '#0C0D10'), preview: '#0C0D10'},
  'livinggraph-mark-light.svg': {label: 'Mark on light', svg: mark('#15131C', '#4B36D6', '#F4F2EC'), preview: '#F4F2EC'},
  'livinggraph-mark-violet.svg': {label: 'Mark on violet', svg: mark('#FFFFFF', '#F2B55A', '#4B36D6'), preview: '#4B36D6'},
  'livinggraph-mark-ink.svg': {label: 'Mono ink, transparent', svg: mark('#15131C', '#15131C'), preview: '#F4F2EC'},
  'livinggraph-mark-paper.svg': {label: 'Mono paper, transparent', svg: mark('#F2EFE8', '#F2EFE8'), preview: '#0C0D10'},
};
