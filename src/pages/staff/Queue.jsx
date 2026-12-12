import { Inbox, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { EmptyState, ErrorState, Page, PageHeader, Skeleton, StatusBadge, UrgencyBadge } from '../../components/ui.jsx';
import { inputClass } from '../../lib/styles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { useRealtime } from '../../hooks/useRealtime.js';
import { CATEGORIES } from '../../lib/constants.js';
import { isFollowUpDue, isOverdue, timeAgo } from '../../lib/format.js';
import { fetchStaffRequests } from '../../services/requests.js';

const URGENCY_ORDER = { urgent: 0, priority: 1, routine: 2 };

/** Tab definitions. Each tab is a filter over the requests the user can see. */
function getTabs(profile) {
  const tabs = [
    { key: 'mine', label: 'My requests', match: (r) => r.assigned_staff_id === profile.id && r.status !== 'closed' },
    { key: 'new', label: 'New', match: (r) => ['submitted', 'assigned'].includes(r.status) },
    { key: 'followups', label: 'Follow-ups', match: isFollowUpDue },
    { key: 'all', label: 'All', match: () => true },
  ];
  if (profile.role === 'coordinator') {
    tabs.splice(2, 0, {
      key: 'review',
      label: 'Review',
      match: (r) => r.status === 'submitted' || (r.urgency === 'urgent' && isOverdue(r)),
    });
  }
  return tabs;
}

/** Urgent first, then the closest due date. Closed requests go last. */
function byPriority(a, b) {
  return (
    (a.status === 'closed') - (b.status === 'closed') ||
    URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] ||
    new Date(a.due_at) - new Date(b.due_at)
  );
}

/** Staff work queue with tabs, search and filters. */
export default function Queue() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const tabs = getTabs(profile);
  const [tab, setTab] = useState(profile.role === 'coordinator' ? 'review' : 'new');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const { data, loading, error, reload } = useLoad(fetchStaffRequests);
  useRealtime('support_requests', null, reload);

  const activeTab = tabs.find((item) => item.key === tab);
  const rows = (data ?? [])
    .filter(activeTab.match)
    .filter((r) => !category || r.category === category)
    .filter((r) => !overdueOnly || isOverdue(r))
    .filter((r) => `${r.summary} ${r.student_name}`.toLowerCase().includes(search.toLowerCase()))
    .sort(byPriority);

  return (
    <Page>
      <PageHeader title="Queue" subtitle="Urgent requests stay at the top until someone accepts them." />

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((item) => {
          const count = (data ?? []).filter(item.match).length;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 transition ${
                tab === item.key
                  ? 'bg-white/10 text-white ring-white/20'
                  : 'text-slate-400 ring-white/5 hover:text-white'
              }`}
            >
              {item.label}
              <span className="rounded-full bg-white/10 px-1.5 text-xs">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by student or summary"
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="w-full sm:w-56">
          <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
            <option value="">All categories</option>
            {Object.entries(CATEGORIES).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-400">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(event) => setOverdueOnly(event.target.checked)}
            className="accent-teal-300"
          />
          Overdue only
        </label>
      </div>

      {loading && <Skeleton rows={5} />}
      {error && <ErrorState onRetry={reload} />}
      {data && !rows.length && (
        <EmptyState icon={Inbox} title="No requests here" text="Try another tab or clear the filters." />
      )}

      {rows.length > 0 && (
        <div className="glass overflow-hidden rounded-2xl">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/5 text-xs tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">Request</th>
                <th className="hidden px-5 py-3 font-medium md:table-cell">Category</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="hidden px-5 py-3 font-medium lg:table-cell">Owner</th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => navigate(`/staff/requests/${r.id}`)}
                  className={`cursor-pointer transition hover:bg-white/[0.04] ${r.urgency === 'urgent' && r.status !== 'closed' ? 'bg-rose-500/[0.04]' : ''}`}
                >
                  <td className="max-w-xs px-5 py-4">
                    <p className="truncate text-slate-100">{r.summary}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{r.student_name}</p>
                  </td>
                  <td className="hidden px-5 py-4 text-slate-300 md:table-cell">{CATEGORIES[r.category].label}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={r.status} />
                      <UrgencyBadge urgency={r.urgency} />
                    </div>
                  </td>
                  <td className="hidden px-5 py-4 text-slate-400 lg:table-cell">{r.staff_name ?? '–'}</td>
                  <td className="hidden px-5 py-4 sm:table-cell">
                    <span className="text-slate-400">{timeAgo(r.created_at)}</span>
                    {isOverdue(r) && <span className="mt-0.5 block text-xs font-medium text-rose-300">Overdue</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
}
