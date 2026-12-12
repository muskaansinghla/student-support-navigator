import { ArrowLeft, Bot, EyeOff, Mail, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import Messages from '../../components/Messages.jsx';
import Timeline from '../../components/Timeline.jsx';
import { Button, Card, ErrorState, Field, Page, Skeleton, StatusBadge, UrgencyBadge } from '../../components/ui.jsx';
import { inputClass } from '../../lib/styles.js';
import { useLoad } from '../../hooks/useLoad.js';
import { useRealtime } from '../../hooks/useRealtime.js';
import { CATEGORIES, CONTACT_OPTIONS, URGENCY } from '../../lib/constants.js';
import { dateTime, isOverdue, toInputValue } from '../../lib/format.js';
import {
  changeStatus,
  fetchActivity,
  fetchStaffRequest,
  reassignRequest,
  setUrgency,
  updatePlan,
} from '../../services/requests.js';

const NEXT_STATUS = {
  submitted: ['assigned', 'accepted'],
  assigned: ['accepted'],
  accepted: ['in_progress', 'awaiting_student', 'resolved'],
  in_progress: ['awaiting_student', 'resolved'],
  awaiting_student: ['in_progress', 'resolved'],
};

const ACTION_LABEL = {
  assigned: 'Approve routing',
  accepted: 'Accept request',
  in_progress: 'Mark in progress',
  awaiting_student: 'Waiting on student',
  resolved: 'Mark resolved',
};

/** Runs a database action, shows a toast and refreshes the page. */
async function run(action, success, onDone) {
  try {
    await action();
    toast.success(success);
    onDone();
  } catch (error) {
    toast.error(error.message ?? 'That did not work.');
  }
}

/** Buttons for the status moves allowed from the current status. */
function StatusActions({ request, onDone }) {
  const moves = NEXT_STATUS[request.status] ?? [];
  if (!moves.length) {
    return (
      <p className="text-sm text-slate-400">
        {request.status === 'resolved' ? 'Waiting for the student to confirm.' : 'This request is closed.'}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {moves.map((status, index) => (
        <Button
          key={status}
          variant={index === 0 ? 'primary' : 'ghost'}
          onClick={() => run(() => changeStatus(request.id, status), `${ACTION_LABEL[status]} done`, onDone)}
        >
          {ACTION_LABEL[status]}
        </Button>
      ))}
    </div>
  );
}

/** Form for the next step the student sees and the private follow-up date. */
function PlanForm({ request, onDone }) {
  const [nextStep, setNextStep] = useState(request.next_step_text ?? '');
  const [nextStepAt, setNextStepAt] = useState(toInputValue(request.next_step_at));
  const [followUpAt, setFollowUpAt] = useState(toInputValue(request.follow_up_at));

  /** Saves the plan with dates converted to ISO strings. */
  function save(event) {
    event.preventDefault();
    const iso = (value) => (value ? new Date(value).toISOString() : null);
    run(
      () => updatePlan(request.id, { nextStep, nextStepAt: iso(nextStepAt), followUpAt: iso(followUpAt) }),
      'Plan saved',
      onDone,
    );
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Next step for the student">
        <textarea
          value={nextStep}
          onChange={(event) => setNextStep(event.target.value)}
          rows={2}
          placeholder="Meet me at the Financial Aid office with your fee receipt."
          className={inputClass}
        />
      </Field>
      <Field label="When">
        <input
          type="datetime-local"
          value={nextStepAt}
          onChange={(event) => setNextStepAt(event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Remind me to follow up" hint="Only staff see this date.">
        <input
          type="datetime-local"
          value={followUpAt}
          onChange={(event) => setFollowUpAt(event.target.value)}
          className={inputClass}
        />
      </Field>
      <Button type="submit" variant="ghost" className="w-full" disabled={!nextStep.trim()}>
        Save plan
      </Button>
    </form>
  );
}

/** Change urgency or send the request to another department, with a reason. */
function RoutingForm({ request, onDone }) {
  const navigate = useNavigate();
  const [urgency, setUrgencyValue] = useState(request.urgency);
  const [category, setCategory] = useState(request.category);
  const [reason, setReason] = useState('');
  const changed = urgency !== request.urgency || category !== request.category;

  /** Saves whichever of urgency and category changed. */
  function save(event) {
    event.preventDefault();
    const action = async () => {
      if (urgency !== request.urgency) await setUrgency(request.id, urgency, reason);
      if (category !== request.category) await reassignRequest(request.id, category, reason);
    };
    const movedAway = category !== request.category;
    run(action, 'Routing updated', movedAway ? () => navigate('/staff/requests') : onDone);
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Urgency">
        <select value={urgency} onChange={(event) => setUrgencyValue(event.target.value)} className={inputClass}>
          {Object.entries(URGENCY).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Category">
        <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
          {Object.entries(CATEGORIES).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      {changed && (
        <Field label="Reason" hint="Saved in the history.">
          <input value={reason} onChange={(event) => setReason(event.target.value)} required className={inputClass} />
        </Field>
      )}
      <Button type="submit" variant="ghost" className="w-full" disabled={!changed || !reason.trim()}>
        Update routing
      </Button>
    </form>
  );
}

/** One request as staff see it, with every action they can take. */
export default function StaffRequest() {
  const { id } = useParams();
  const request = useLoad(() => fetchStaffRequest(id), [id]);
  const activity = useLoad(() => fetchActivity(id), [id]);

  /** Refreshes the request and its history after any change. */
  function refresh() {
    request.reload();
    activity.reload();
  }
  useRealtime('support_requests', `id=eq.${id}`, refresh);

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
  const open = data.status !== 'closed';

  return (
    <Page>
      <Link
        to="/staff/requests"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="size-4" /> Queue
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-teal-200">
            {CATEGORIES[data.category].label} · {data.department_name}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-white">Request from {data.student_name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Received {dateTime(data.created_at)}
            {isOverdue(data) && <span className="ml-2 font-medium text-rose-300">Overdue</span>}
          </p>
        </div>
        <div className="flex gap-2">
          <StatusBadge status={data.status} />
          <UrgencyBadge urgency={data.urgency} showRoutine />
        </div>
      </div>

      {data.safety_flag && (
        <Card tone="alert" className="mb-6 flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-rose-300" />
          <p className="text-sm text-rose-100">
            The message matched safety phrases. Contact the student as soon as possible and follow the campus safety
            process.
          </p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-3 font-semibold text-white">Student's message</h2>
            <p className="text-slate-100">{data.summary}</p>
            {data.original_text ? (
              <p className="mt-4 rounded-xl bg-white/[0.03] p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-300">
                {data.original_text}
              </p>
            ) : (
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                <EyeOff className="size-4" /> Only the Counselling Team can read the full message.
              </p>
            )}
            <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Bot className="size-3.5" />
              {data.ai_source === 'llm' ? 'Sorted by AI' : 'Sorted by keyword match'}
              {data.ai_confidence !== null && ` · ${Math.round(data.ai_confidence * 100)}% confidence`}
              {data.student_override && ' · Student changed the suggestion'}
            </p>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold text-white">Messages</h2>
            <Messages requestId={id} allowInternal disabled={!open} />
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold text-white">History</h2>
            {activity.data && <Timeline items={activity.data} />}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold text-white">Status</h2>
            <StatusActions request={data} onDone={refresh} />
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-white">Student</h2>
            <p className="text-sm text-slate-200">{data.student_name}</p>
            {data.student_course && <p className="text-sm text-slate-400">{data.student_course}</p>}
            <a
              href={`mailto:${data.student_email}`}
              className="mt-2 flex items-center gap-2 text-sm text-teal-200 hover:text-teal-100"
            >
              <Mail className="size-4" /> {data.student_email}
            </a>
            <p className="mt-3 text-xs text-slate-500">Prefers: {CONTACT_OPTIONS[data.preferred_contact]}</p>
          </Card>

          {open && (
            <>
              <Card>
                <h2 className="mb-4 font-semibold text-white">Plan</h2>
                <PlanForm key={data.updated_at} request={data} onDone={refresh} />
              </Card>
              <Card>
                <h2 className="mb-4 font-semibold text-white">Routing</h2>
                <RoutingForm key={data.updated_at} request={data} onDone={refresh} />
              </Card>
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
