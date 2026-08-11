import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { CheckIcon, CloseIcon } from './Icons';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = nextId++;
      setItems((prev) => [...prev, { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 3200);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
        aria-live="polite"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-soft animate-slide-up ${
              item.tone === 'error'
                ? 'border-red-200 bg-white text-red-800'
                : item.tone === 'info'
                  ? 'border-ink-200 bg-white text-ink-800'
                  : 'border-emerald-200 bg-white text-emerald-900'
            }`}
          >
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                item.tone === 'error'
                  ? 'bg-red-50 text-red-600'
                  : item.tone === 'info'
                    ? 'bg-ink-100 text-ink-600'
                    : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {item.tone === 'error' ? (
                <CloseIcon width={14} height={14} />
              ) : (
                <CheckIcon width={14} height={14} />
              )}
            </span>
            <p className="flex-1 pt-0.5 text-sm font-medium">{item.message}</p>
            <button
              type="button"
              className="rounded-lg p-1 text-ink-400 hover:bg-ink-50 hover:text-ink-600"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
