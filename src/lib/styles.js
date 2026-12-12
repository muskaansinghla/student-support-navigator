const BUTTON_STYLES = {
  primary:
    'bg-gradient-to-r from-teal-300 to-cyan-300 text-slate-950 shadow-lg shadow-teal-500/20 hover:brightness-110',
  ghost: 'bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10',
  danger: 'bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/25',
};

/** Shared button classes, also used for links that look like buttons. */
export function buttonClass(variant = 'primary') {
  return `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${BUTTON_STYLES[variant]}`;
}

export const inputClass =
  'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-teal-300/50 focus:bg-white/[0.06] focus:outline-none';
