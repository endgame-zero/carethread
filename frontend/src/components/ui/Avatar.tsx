import { initials } from '../../lib/format';

const PALETTES = [
  'bg-primary-100 text-primary-800',
  'bg-accent-100 text-accent-800',
  'bg-emerald-100 text-emerald-800',
  'bg-amber-100 text-amber-900',
  'bg-ink-100 text-ink-700',
];

function paletteFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i) * 17) % 997;
  return PALETTES[hash % PALETTES.length];
}

export function Avatar({
  name,
  size = 'md',
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'lg'
      ? 'h-12 w-12 text-sm'
      : size === 'sm'
        ? 'h-8 w-8 text-[11px]'
        : 'h-10 w-10 text-sm';
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ring-2 ring-white ${paletteFor(name)} ${dims}`}
    >
      {initials(name) || '?'}
    </div>
  );
}
