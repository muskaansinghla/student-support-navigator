import { ArrowRight, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { CATEGORIES } from '../lib/constants.js';
import { timeAgo } from '../lib/format.js';
import { StatusBadge, UrgencyBadge } from './ui.jsx';

/** Clickable summary of one request in the student's lists. */
export default function RequestCard({ request }) {
  return (
    <Link
      to={`/student/requests/${request.id}`}
      className="glass group block rounded-2xl p-5 transition duration-300 hover:-translate-y-0.5 hover:border-white/15"
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={request.status} />
        <UrgencyBadge urgency={request.urgency} />
        <span className="ml-auto text-xs text-slate-500">Updated {timeAgo(request.updated_at)}</span>
      </div>
      <p className="mt-3 font-medium text-white">{request.department.name}</p>
      <p className="mt-1 line-clamp-2 text-sm text-slate-400">{request.case.summary}</p>
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <UserRound className="size-3.5" />
          {request.staff?.full_name ?? 'Waiting for a staff member'}
        </span>
        <span className="flex items-center gap-1 text-teal-200/80 opacity-0 transition group-hover:opacity-100">
          {CATEGORIES[request.category].label}
          <ArrowRight className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}
