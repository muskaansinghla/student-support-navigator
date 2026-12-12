import { ArrowRight, Inbox, MessageCircleReply, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import RequestCard from '../../components/RequestCard.jsx';
import { Card, EmptyState, ErrorState, Page, Skeleton } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { useRealtime } from '../../hooks/useRealtime.js';
import { OPEN_STATUSES } from '../../lib/constants.js';
import { firstName } from '../../lib/format.js';
import { fetchMyRequests } from '../../services/requests.js';

/** Student dashboard: start a new request and see the active ones. */
export default function Home() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useLoad(fetchMyRequests);
  useRealtime('support_requests', null, reload);

  const active = (data ?? []).filter(
    (request) => OPEN_STATUSES.includes(request.status) || request.status === 'resolved',
  );
  const waitingOnYou = active.filter((request) => ['awaiting_student', 'resolved'].includes(request.status)).length;

  return (
    <Page>
      <h1 className="text-3xl font-semibold tracking-tight text-white">Hi {firstName(profile.full_name)}</h1>
      <p className="mt-1.5 text-slate-400">How can we help today?</p>

      <Link
        to="/student/new"
        className="group relative mt-8 block overflow-hidden rounded-3xl bg-gradient-to-br from-teal-400/20 via-cyan-400/10 to-indigo-500/20 p-6 ring-1 ring-white/10 transition hover:ring-teal-300/30 sm:p-8"
      >
        <Sparkles className="absolute top-6 right-6 size-24 text-white/[0.04] transition duration-700 group-hover:rotate-12 group-hover:text-white/[0.07]" />
        <p className="text-sm font-medium text-teal-200">Get support</p>
        <p className="mt-2 max-w-md text-2xl font-semibold text-white">
          Tell us what's going on. We'll find the right people.
        </p>
        <span className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-slate-950 transition group-hover:gap-3">
          Start a request <ArrowRight className="size-4" />
        </span>
      </Link>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card className="flex items-center gap-4">
          <span className="grid size-11 place-items-center rounded-2xl bg-sky-400/10 text-sky-300">
            <Inbox className="size-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold text-white">{loading ? '–' : active.length}</p>
            <p className="text-sm text-slate-400">Active requests</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <span className="grid size-11 place-items-center rounded-2xl bg-violet-400/10 text-violet-300">
            <MessageCircleReply className="size-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold text-white">{loading ? '–' : waitingOnYou}</p>
            <p className="text-sm text-slate-400">Waiting for your reply</p>
          </div>
        </Card>
      </div>

      <div className="mt-10 mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Your active requests</h2>
        <Link to="/student/requests" className="text-sm text-teal-200 hover:text-teal-100">
          See all
        </Link>
      </div>
      {loading && <Skeleton rows={2} />}
      {error && <ErrorState onRetry={reload} />}
      {data && !active.length && (
        <EmptyState
          icon={Inbox}
          title="No active requests"
          text="When you ask for help, you can follow every step here."
        />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {active.slice(0, 4).map((request) => (
          <RequestCard key={request.id} request={request} />
        ))}
      </div>
    </Page>
  );
}
