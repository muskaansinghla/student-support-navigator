import { AlarmClock, CircleCheckBig, Inbox, Siren } from 'lucide-react';
import { Link } from 'react-router';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, ErrorState, Page, PageHeader, Skeleton, StatusBadge, UrgencyBadge } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { CATEGORIES } from '../../lib/constants.js';
import { firstName, isOverdue, timeAgo } from '../../lib/format.js';
import { closeStaleRequests, fetchStaffRequests, fetchStats } from '../../services/requests.js';

const BAR_COLORS = ['#5eead4', '#a5b4fc', '#c4b5fd', '#7dd3fc', '#fcd34d', '#94a3b8'];

/** Loads the numbers after closing requests that waited 7 days for the student. */
async function loadOverview() {
  await closeStaleRequests();
  const [stats, requests] = await Promise.all([fetchStats(), fetchStaffRequests()]);
  return { stats, requests };
}

/** One number tile on the Overview. */
function Stat({ icon: Icon, label, value, tone }) {
  return (
    <Card className="flex items-center gap-4">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tone}`}>
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-2xl font-semibold text-white">{value}</p>
        <p className="text-sm text-slate-400">{label}</p>
      </div>
    </Card>
  );
}

/** Staff dashboard with workload numbers, requests by category and what needs attention. */
export default function Overview() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useLoad(loadOverview);

  if (loading)
    return (
      <Page>
        <Skeleton rows={4} />
      </Page>
    );
  if (error)
    return (
      <Page>
        <ErrorState onRetry={reload} />
      </Page>
    );

  const { stats, requests } = data;
  const chart = Object.entries(stats.by_category).map(([category, count]) => ({
    name: CATEGORIES[category].label.split(' ')[0],
    count,
  }));
  const attention = requests
    .filter((request) => request.status !== 'closed' && (request.urgency === 'urgent' || isOverdue(request)))
    .slice(0, 5);
  const correctionRate = stats.total ? Math.round((stats.reassigned / stats.total) * 100) : 0;

  return (
    <Page>
      <PageHeader
        title={`Good to see you, ${firstName(profile.full_name)}`}
        subtitle="Here's how student requests are moving."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Inbox} label="Open requests" value={stats.open} tone="bg-sky-400/10 text-sky-300" />
        <Stat icon={Siren} label="Urgent" value={stats.urgent} tone="bg-rose-400/10 text-rose-300" />
        <Stat icon={AlarmClock} label="Overdue" value={stats.overdue} tone="bg-amber-400/10 text-amber-300" />
        <Stat icon={CircleCheckBig} label="Resolved" value={stats.resolved} tone="bg-emerald-400/10 text-emerald-300" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 font-semibold text-white">Requests by category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -20 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {chart.map((entry, index) => (
                    <Cell key={entry.name} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-center gap-10">
          <div>
            <p className="text-sm text-slate-400">Average time to accept</p>
            <p className="mt-1 text-3xl font-semibold text-white">
              {stats.avg_accept_hours ?? '–'}
              <span className="ml-1 text-base font-normal text-slate-400">hours</span>
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-400">AI suggestions corrected by staff</p>
            <p className="mt-1 text-3xl font-semibold text-white">
              {correctionRate}%
              <span className="ml-2 text-base font-normal text-slate-400">
                {stats.reassigned} of {stats.total}
              </span>
            </p>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-white">Needs attention</h2>
          <Link to="/staff/requests" className="text-sm text-teal-200 hover:text-teal-100">
            Open queue
          </Link>
        </div>
        {!attention.length && (
          <p className="py-6 text-center text-sm text-slate-400">Nothing urgent or overdue. Nice work.</p>
        )}
        <ul className="divide-y divide-white/5">
          {attention.map((request) => (
            <li key={request.id}>
              <Link
                to={`/staff/requests/${request.id}`}
                className="flex flex-wrap items-center gap-3 py-3 transition hover:opacity-80"
              >
                <UrgencyBadge urgency={request.urgency} />
                <StatusBadge status={request.status} />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{request.summary}</span>
                <span className="text-xs text-slate-500">{timeAgo(request.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
