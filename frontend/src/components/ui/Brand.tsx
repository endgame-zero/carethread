import { Link } from 'react-router-dom';

export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims =
    size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const stroke = size === 'lg' ? 2.2 : 2.4;
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-800 text-white shadow-sm ${dims}`}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
        <path
          d="M4 16c3-7 5.5-9 8-9s5 2 8 9"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          className="animate-thread-draw"
          style={{ strokeDasharray: 120 }}
        />
        <circle cx="12" cy="7" r="1.8" fill="#fcead7" />
      </svg>
    </div>
  );
}

export function Brand({
  compact = false,
  to,
  inverted = false,
}: {
  compact?: boolean;
  to?: string;
  inverted?: boolean;
}) {
  const content = (
    <>
      <BrandMark size={compact ? 'sm' : 'md'} />
      <div className="min-w-0 leading-tight">
        <p
          className={`truncate font-display text-lg font-extrabold tracking-tight ${
            inverted ? 'text-white' : 'text-ink-950'
          }`}
        >
          CareThread
        </p>
        {!compact && (
          <p
            className={`text-[11px] font-medium tracking-wide ${
              inverted ? 'text-primary-100/80' : 'text-ink-500'
            }`}
          >
            Care that stays connected
          </p>
        )}
      </div>
    </>
  );

  const className = 'flex items-center gap-2.5';
  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    );
  }
  return <div className={className}>{content}</div>;
}
