import { dateTime } from '../lib/format.js';

/** Vertical list of everything that happened on a request. */
export default function Timeline({ items }) {
  return (
    <ol className="relative space-y-5 border-l border-white/10 pl-5">
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-teal-300/80 ring-4 ring-ink" />
          <p className="text-sm text-slate-200">{item.action}</p>
          {item.detail && <p className="mt-0.5 text-sm text-slate-400">{item.detail}</p>}
          <p className="mt-0.5 text-xs text-slate-500">
            {item.actor?.full_name ?? 'System'} · {dateTime(item.created_at)}
          </p>
        </li>
      ))}
    </ol>
  );
}
