import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastSequence = 1;

const TOAST_STYLES: Record<
  ToastVariant,
  { wrap: string; iconColor: string; icon: typeof Info; live: 'polite' | 'assertive' }
> = {
  success: {
    wrap: 'bg-[var(--surface)] border-[#B4D8C6]',
    iconColor: 'text-[var(--success)]',
    icon: CheckCircle2,
    live: 'polite',
  },
  warning: {
    wrap: 'bg-[var(--accent-tint)] border-[#E5C690]',
    iconColor: 'text-[var(--accent-ink)]',
    icon: AlertTriangle,
    live: 'assertive',
  },
  error: {
    wrap: 'bg-[var(--danger-tint)] border-[#E4B3AF]',
    iconColor: 'text-[var(--danger)]',
    icon: AlertCircle,
    live: 'assertive',
  },
  info: {
    wrap: 'bg-[var(--surface)] border-[var(--border-strong)]',
    iconColor: 'text-[var(--primary)]',
    icon: Info,
    live: 'polite',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = toastSequence++;
      setToasts((current) => [...current.slice(-3), { ...toast, id }]);
      const ttl = toast.variant === 'error' || toast.variant === 'warning' ? 6500 : 4200;
      window.setTimeout(() => {
        dismiss(id);
      }, ttl);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        className="fixed top-4 right-4 z-[1300] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))] pointer-events-none"
        aria-label="Notifications"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.variant];
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              role={style.live === 'assertive' ? 'alert' : 'status'}
              aria-live={style.live}
              className={[
                'pointer-events-auto border rounded-[8px] px-3.5 py-3 shadow-[var(--shadow-float)]',
                'flex items-start gap-2.5 text-[var(--ink)]',
                style.wrap,
              ].join(' ')}
            >
              <Icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${style.iconColor}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug">{item.title}</p>
                {item.description && (
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="p-1 -mr-1 -mt-1 rounded-[4px] text-[var(--ink-muted)] hover:bg-black/5 hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
