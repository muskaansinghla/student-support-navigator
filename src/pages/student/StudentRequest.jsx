import { ArrowLeft, CalendarClock, MapPin, Star, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import Messages from '../../components/Messages.jsx';
import Timeline from '../../components/Timeline.jsx';
import { Button, Card, ErrorState, Page, Skeleton, StatusBadge, UrgencyBadge } from '../../components/ui.jsx';
import { inputClass } from '../../lib/styles.js';
import { useLoad } from '../../hooks/useLoad.js';
import { useRealtime } from '../../hooks/useRealtime.js';
import { CATEGORIES, CONTACT_OPTIONS } from '../../lib/constants.js';
import { dateTime } from '../../lib/format.js';
import { changeStatus, fetchActivity, fetchFeedback, fetchMyRequest, rateRequest } from '../../services/requests.js';

const PROGRESS = [
  { label: 'Sent', statuses: ['submitted', 'assigned'] },
  { label: 'Accepted', statuses: ['accepted'] },
  { label: 'In progress', statuses: ['in_progress', 'awaiting_student'] },
  { label: 'Resolved', statuses: ['resolved'] },
  { label: 'Closed', statuses: ['closed'] },
];

/** Horizontal tracker showing how far the request has moved. */
function ProgressBar({ status }) {
  const current = PROGRESS.findIndex((step) => step.statuses.includes(status));
  return (
    <ol className="grid grid-cols-5 gap-2">
      {PROGRESS.map((step, index) => (
        <li key={step.label}>
          <div
            className={`h-1.5 rounded-full transition-colors duration-700 ${index <= current ? 'bg-teal-300' : 'bg-white/10'}`}
          />
          <p className={`mt-2 text-xs ${index <= current ? 'text-slate-200' : 'text-slate-500'}`}>{step.label}</p>
        </li>
      ))}
    </ol>
  );
}

/** Star rating and comment shown once a request is closed. */
function Feedback({ requestId }) {
  const { data: saved, loading, reload } = useLoad(() => fetchFeedback(requestId), [requestId]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  if (loading) return null;
  if (saved) return <p className="text-sm text-slate-400">Thanks for rating this support {saved.rating}/5.</p>;

  return (
    <div>
      <p className="mb-3 font-medium text-white">How was the support you received?</p>
      <div className="mb-3 flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} onClick={() => setRating(value)} aria-label={`${value} stars`}>
            <Star
              className={`size-7 transition ${value <= rating ? 'fill-amber-300 text-amber-300' : 'text-slate-600 hover:text-slate-400'}`}
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        rows={2}
        placeholder="Anything we could do better? (optional)"
        className={inputClass}
      />
      <Button className="mt-3" disabled={!rating} onClick={() => rateRequest(requestId, rating, comment).then(reload)}>
        Send rating
      </Button>
    </div>
  );
}

/** One request as the student sees it: progress, next step, messages and history. */
export default function StudentRequest() {
  const { id } = useParams();
  const request = useLoad(() => fetchMyRequest(id), [id]);
  const activity = useLoad(() => fetchActivity(id), [id]);
  const [busy, setBusy] = useState(false);

  useRealtime('support_requests', `id=eq.${id}`, () => {
    request.reload();
    activity.reload();
  });

  /** Changes the status and refreshes the page data. */
  async function move(status, message) {
    setBusy(true);
    try {
      await changeStatus(id, status);
      toast.success(message);
      await Promise.all([request.reload(), activity.reload()]);
    } catch {
      toast.error('That did not work. Please try again.');
    }
    setBusy(false);
  }

  if (request.loading)
    return (
      <Page>
        <Skeleton rows={4} />
      </Page>
    );
  if (request.error)
    return (
      <Page>
        <ErrorState onRetry={request.reload} />
      </Page>
    );
  const data = request.data;

  return (
    <Page>
      <Link
        to="/student/requests"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="size-4" /> My requests
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-teal-200">{CATEGORIES[data.category].label}</p>
          <h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">{data.department.name}</h1>
          <p className="mt-1 text-sm text-slate-500">Sent {dateTime(data.created_at)}</p>
        </div>
        <div className="flex gap-2">
          <StatusBadge status={data.status} />
          <UrgencyBadge urgency={data.urgency} />
        </div>
      </div>

      <Card className="mb-6">
        <ProgressBar status={data.status} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {data.next_step_text && (
            <Card tone="accent">
              <p className="text-xs font-medium tracking-wider text-teal-200 uppercase">Next step</p>
              <p className="mt-2 text-lg text-white">{data.next_step_text}</p>
              {data.next_step_at && (
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-300">
                  <CalendarClock className="size-4" /> {dateTime(data.next_step_at)}
                </p>
              )}
            </Card>
          )}

          {data.status === 'resolved' && (
            <Card>
              <p className="font-medium text-white">Is this sorted for you?</p>
              <p className="mt-1 text-sm text-slate-400">
                The team marked this as resolved. It closes by itself after 7 days.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button loading={busy} onClick={() => move('closed', 'Glad it worked out.')}>
                  Yes, it's resolved
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => move('in_progress', 'We have told the team.')}>
                  I still need help
                </Button>
              </div>
            </Card>
          )}

          {data.status === 'closed' && data.closed_reason !== 'withdrawn' && (
            <Card>
              <Feedback requestId={id} />
            </Card>
          )}

          <Card>
            <h2 className="mb-4 font-semibold text-white">Messages</h2>
            <Messages requestId={id} disabled={data.status === 'closed'} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-semibold text-white">Who's helping</h2>
            <p className="flex items-center gap-2 text-sm text-slate-200">
              <UserRound className="size-4 text-slate-400" />
              {data.staff?.full_name ?? 'Not picked up yet'}
            </p>
            <p className="mt-2 flex items-start gap-2 text-sm text-slate-400">
              <MapPin className="mt-0.5 size-4 shrink-0" />
              {data.department.location}, {data.department.hours}
            </p>
            <p className="mt-3 text-xs text-slate-500">You asked for: {CONTACT_OPTIONS[data.case.preferred_contact]}</p>
            {['submitted', 'assigned'].includes(data.status) && (
              <Button
                variant="danger"
                className="mt-5 w-full"
                disabled={busy}
                onClick={() => move('closed', 'Request withdrawn.')}
              >
                Withdraw request
              </Button>
            )}
          </Card>

          <Card>
            <h2 className="mb-2 font-semibold text-white">What you shared</h2>
            <p className="text-sm text-slate-300">{data.case.summary}</p>
            <details className="mt-3 text-sm text-slate-400">
              <summary className="cursor-pointer text-slate-500 hover:text-slate-300">Full message</summary>
              <p className="mt-2 whitespace-pre-wrap">{data.case.original_text}</p>
            </details>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold text-white">History</h2>
            {activity.data && <Timeline items={activity.data} />}
          </Card>
        </div>
      </div>
    </Page>
  );
}
