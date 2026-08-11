export function Spinner({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      width={20}
      height={20}
      aria-hidden
    >
      <circle
        className="opacity-20"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8V0C5.4 0 0 5.4 0 12h4z"
      />
    </svg>
  );
}

export function FullPageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex h-full min-h-[50vh] w-full flex-col items-center justify-center gap-3 text-ink-500">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-card ring-1 ring-ink-100">
        <Spinner className="h-7 w-7 text-primary-600" />
      </div>
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function SectionLoader() {
  return (
    <div className="flex items-center justify-center py-20 text-ink-400">
      <Spinner className="h-6 w-6 text-primary-600" />
    </div>
  );
}
