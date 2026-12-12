import { motion } from 'motion/react';
import { LoaderCircle } from 'lucide-react';
import { STATUSES, URGENCY } from '../lib/constants.js';
import { buttonClass } from '../lib/styles.js';

const CARD_TONES = {
  default: 'glass',
  accent: 'bg-teal-400/[0.07] ring-1 ring-teal-300/25',
  alert: 'bg-rose-500/[0.08] ring-1 ring-rose-400/30',
};

/** Fades and lifts page content in on mount. */
export function Page({ children, narrow = false }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`mx-auto w-full px-4 pt-8 pb-28 sm:px-6 md:pb-12 ${narrow ? 'max-w-3xl' : 'max-w-6xl'}`}
    >
      {children}
    </motion.main>
  );
}

/** Page title with an optional subtitle and actions on the right. */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-slate-400">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Frosted glass panel used for every content block. Tones highlight next steps and alerts. */
export function Card({ tone = 'default', children, className = '', ...props }) {
  return (
    <div className={`rounded-2xl p-5 sm:p-6 ${CARD_TONES[tone]} ${className}`} {...props}>
      {children}
    </div>
  );
}

/** Button with a loading state. */
export function Button({ variant = 'primary', loading = false, className = '', children, ...props }) {
  return (
    <button {...props} className={`${buttonClass(variant)} ${className}`} disabled={loading || props.disabled}>
      {loading && <LoaderCircle className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/** Small rounded label. */
function Badge({ tone, children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${tone}`}>
      {children}
    </span>
  );
}

/** Badge coloured by request status. */
export function StatusBadge({ status }) {
  return <Badge tone={STATUSES[status].tone}>{STATUSES[status].label}</Badge>;
}

/** Badge coloured by urgency. Routine is hidden unless asked for. */
export function UrgencyBadge({ urgency, showRoutine = false }) {
  if (urgency === 'routine' && !showRoutine) return null;
  return <Badge tone={URGENCY[urgency].tone}>{URGENCY[urgency].label}</Badge>;
}

/** Label wrapper for form inputs. */
export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

/** Grey placeholder blocks shown while data loads. */
export function Skeleton({ rows = 3 }) {
  return (
    <div className="space-y-3" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-20 animate-pulse rounded-2xl bg-white/[0.04]" />
      ))}
    </div>
  );
}

/** Friendly message for empty lists, with an optional action. */
export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 size-8 text-slate-500" />}
      <p className="font-medium text-slate-200">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-400">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

/** Error box with a retry button. */
export function ErrorState({ onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-400/20 bg-rose-500/5 p-6 text-center">
      <p className="text-rose-200">Something went wrong while loading this page.</p>
      <Button variant="ghost" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
