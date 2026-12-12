import { Inbox } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import RequestCard from '../../components/RequestCard.jsx';
import { EmptyState, ErrorState, Page, PageHeader, Skeleton } from '../../components/ui.jsx';
import { buttonClass } from '../../lib/styles.js';
import { useLoad } from '../../hooks/useLoad.js';
import { useRealtime } from '../../hooks/useRealtime.js';
import { fetchMyRequests } from '../../services/requests.js';

const TABS = [
  { key: 'active', label: 'Active' },
  { key: 'closed', label: 'Closed' },
];

/** All requests of the student, split into active and closed. */
export default function MyRequests() {
  const [tab, setTab] = useState('active');
  const { data, loading, error, reload } = useLoad(fetchMyRequests);
  useRealtime('support_requests', null, reload);

  const shown = (data ?? []).filter((request) => (request.status === 'closed') === (tab === 'closed'));

  return (
    <Page>
      <PageHeader title="My Requests" subtitle="Every request you've made and where it stands.">
        <Link to="/student/new" className={buttonClass()}>
          New request
        </Link>
      </PageHeader>

      <div role="tablist" className="mb-6 inline-flex rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-1.5 text-sm transition ${tab === key ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && <Skeleton />}
      {error && <ErrorState onRetry={reload} />}
      {data && !shown.length && (
        <EmptyState icon={Inbox} title={tab === 'active' ? 'Nothing open right now' : 'No closed requests yet'} />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((request) => (
          <RequestCard key={request.id} request={request} />
        ))}
      </div>
    </Page>
  );
}
