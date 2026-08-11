interface Tab<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      className="inline-flex max-w-full overflow-x-auto rounded-xl border border-ink-200/80 bg-ink-50/80 p-1"
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              active
                ? 'bg-white text-primary-800 shadow-sm ring-1 ring-ink-200/60'
                : 'text-ink-500 hover:text-ink-800'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                  active ? 'bg-primary-50 text-primary-700' : 'bg-ink-100 text-ink-500'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
