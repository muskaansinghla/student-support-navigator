import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, CircleAlert, MapPin, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { HelpPanel } from '../../components/HelpNow.jsx';
import { Button, Card, Field, Page } from '../../components/ui.jsx';
import { buttonClass, inputClass } from '../../lib/styles.js';
import { useLoad } from '../../hooks/useLoad.js';
import { CATEGORIES, CATEGORY_KEYS, CONTACT_OPTIONS, RESPONSE_TIME } from '../../lib/constants.js';
import { analyzeConcern } from '../../services/ai.js';
import { fetchDepartments, submitCase } from '../../services/requests.js';
import { hasSafetyConcern } from '../../services/safety.js';
import { buildSubmission, getUrgency, needsReview } from '../../services/triage.js';

const STEPS = ['Describe', 'Review', 'Confirm'];
const MIN_LENGTH = 20;

/** Numbered progress bar for the three steps. */
function StepIndicator({ current }) {
  return (
    <ol className="mb-8 flex items-center gap-3">
      {STEPS.map((label, index) => (
        <li key={label} className="flex items-center gap-3">
          <span
            className={`grid size-7 place-items-center rounded-full text-xs font-semibold transition ${
              index <= current ? 'bg-teal-300 text-slate-950' : 'bg-white/5 text-slate-500 ring-1 ring-white/10'
            }`}
          >
            {index < current ? <Check className="size-3.5" /> : index + 1}
          </span>
          <span className={`hidden text-sm sm:inline ${index <= current ? 'text-white' : 'text-slate-500'}`}>
            {label}
          </span>
          {index < STEPS.length - 1 && <span className="h-px w-6 bg-white/10 sm:w-12" />}
        </li>
      ))}
    </ol>
  );
}

/** Wraps each step so it slides in and out. */
function Step({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

/** One selectable category card, showing the reason when it was suggested. */
function CategoryOption({ category, selected, reason, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={`rounded-2xl p-4 text-left ring-1 transition ${
        selected ? 'bg-teal-400/10 ring-teal-300/40' : 'bg-white/[0.03] ring-white/10 hover:bg-white/[0.06]'
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-medium text-white">{CATEGORIES[category].label}</span>
        <span
          className={`grid size-5 place-items-center rounded-full ${selected ? 'bg-teal-300 text-slate-950' : 'ring-1 ring-white/20'}`}
        >
          {selected && <Check className="size-3" />}
        </span>
      </span>
      <span className="mt-1 block text-xs text-slate-400">{reason ?? CATEGORIES[category].hint}</span>
    </button>
  );
}

/** Three-step flow: describe the concern, review the suggestion, confirm who sees it. */
export default function GetSupport() {
  const [step, setStep] = useState(0);
  const [text, setText] = useState('');
  const [timeSensitive, setTimeSensitive] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState('');
  const [contact, setContact] = useState('in_person');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data: departments } = useLoad(fetchDepartments);

  const safety = hasSafetyConcern(text);
  const urgency = getUrgency(text, timeSensitive);
  const chosenDepartments = (departments ?? []).filter((department) => categories.includes(department.category));
  const reasons = Object.fromEntries((analysis?.suggestions ?? []).map((item) => [item.category, item.reason]));

  /** Sends the text for analysis and moves to the review step. */
  async function analyze() {
    setBusy(true);
    const result = await analyzeConcern(text);
    setAnalysis(result);
    setCategories(result.suggestions.map((item) => item.category));
    setSummary(result.summary);
    setBusy(false);
    setStep(1);
  }

  /** Adds or removes a category from the selection. */
  function toggle(category) {
    setCategories((current) =>
      current.includes(category) ? current.filter((item) => item !== category) : [...current, category],
    );
  }

  /** Creates the case in the database and shows the done screen. */
  async function submit() {
    setBusy(true);
    try {
      await submitCase(buildSubmission({ text, summary, categories, analysis, timeSensitive, contact }));
      setStep(3);
    } catch {
      toast.error('Your request could not be sent. Please try again.');
    }
    setBusy(false);
  }

  return (
    <Page narrow>
      {step < 3 && <StepIndicator current={step} />}
      <AnimatePresence mode="wait">
        {step === 0 && (
          <Step key="describe">
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">What's going on?</h1>
            <p className="mt-2 text-slate-400">
              Write it the way you'd tell a friend. You don't need to know which department handles it.
            </p>
            <Card className="mt-6">
              <textarea
                autoFocus
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={7}
                maxLength={2000}
                placeholder="For example: I'm struggling with my studies because of money problems at home, and I don't know who to talk to."
                className={`${inputClass} resize-none text-base leading-relaxed`}
              />
              <div className="mt-2 flex justify-between text-xs text-slate-500">
                <span>What is happening, and since when?</span>
                <span>{text.length} / 2000</span>
              </div>
              <label className="mt-5 flex items-center gap-3 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={timeSensitive}
                  onChange={(event) => setTimeSensitive(event.target.checked)}
                  className="size-4 accent-teal-300"
                />
                This is time-sensitive (a deadline in the next day or two)
              </label>
            </Card>
            <p className="mt-4 text-xs text-slate-500">
              Your message is analysed on this computer and is only shared with the teams you approve in step 3.
            </p>
            <div className="mt-6 flex justify-end">
              <Button onClick={analyze} loading={busy} disabled={text.trim().length < MIN_LENGTH}>
                {busy ? 'Reading your message...' : 'Continue'}
              </Button>
            </div>
          </Step>
        )}

        {step === 1 && analysis && (
          <Step key="review">
            {safety && (
              <Card tone="alert" className="mb-6">
                <p className="mb-1 flex items-center gap-2 font-medium text-rose-100">
                  <CircleAlert className="size-5" /> You don't have to wait for a reply
                </p>
                <p className="mb-4 text-sm text-rose-100/70">
                  If you are in danger right now, please call one of these. Your request will also be marked urgent.
                </p>
                <HelpPanel />
              </Card>
            )}
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">Here's who can help</h1>
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-400">
              <Sparkles className="size-4 text-teal-200" />
              {analysis.source === 'llm' ? 'Suggested by AI' : 'Suggested by keyword match'}. You can change anything.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {CATEGORY_KEYS.map((category) => (
                <CategoryOption
                  key={category}
                  category={category}
                  selected={categories.includes(category)}
                  reason={reasons[category]}
                  onToggle={() => toggle(category)}
                />
              ))}
            </div>
            <Card className="mt-6 space-y-5">
              <Field label="Summary the teams will see first" hint="Edit it if something is missing or wrong.">
                <textarea
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  rows={2}
                  maxLength={200}
                  className={`${inputClass} resize-none`}
                />
              </Field>
              <div>
                <span className="mb-2 block text-sm font-medium text-slate-300">
                  How would you like to be contacted?
                </span>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(CONTACT_OPTIONS).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setContact(key)}
                      className={`rounded-full px-4 py-2 text-sm ring-1 transition ${
                        contact === key
                          ? 'bg-white/10 text-white ring-teal-300/40'
                          : 'text-slate-400 ring-white/10 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
            <div className="mt-6 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(0)}>
                <ArrowLeft className="size-4" /> Back
              </Button>
              <Button onClick={() => setStep(2)} disabled={!categories.length || summary.trim().length < 5}>
                Continue
              </Button>
            </div>
          </Step>
        )}

        {step === 2 && (
          <Step key="confirm">
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">Who will see this</h1>
            <p className="mt-2 text-slate-400">
              Only these teams can read your message. Each one gets its own request.
            </p>
            <div className="mt-6 space-y-3">
              {chosenDepartments.map((department) => (
                <Card key={department.id} className="flex items-start gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-400/10 text-teal-200">
                    <MapPin className="size-4" />
                  </span>
                  <div>
                    <p className="font-medium text-white">{department.name}</p>
                    <p className="text-sm text-slate-400">{department.description}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {department.location} · {department.hours}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
            <Card className="mt-6 space-y-3 text-sm text-slate-300">
              <p>
                Expected first response: <span className="font-medium text-white">{RESPONSE_TIME[urgency]}</span>
              </p>
              {needsReview({ text, categories, ...analysis }) && (
                <p className="text-slate-400">
                  A coordinator will check it first to make sure it reaches the right team.
                </p>
              )}
              {categories.includes('wellbeing') && categories.length > 1 && (
                <p className="text-slate-400">
                  Other teams will only see your summary. Your full message stays with the Counselling Team.
                </p>
              )}
              <label className="flex items-start gap-3 pt-2">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  className="mt-0.5 size-4 accent-teal-300"
                />
                I agree that the teams listed above can read what I've shared.
              </label>
            </Card>
            <div className="mt-6 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>
                <ArrowLeft className="size-4" /> Back
              </Button>
              <Button onClick={submit} loading={busy} disabled={!consent}>
                Send request
              </Button>
            </div>
          </Step>
        )}

        {step === 3 && (
          <Step key="done">
            <Card className="py-12 text-center">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                className="mx-auto grid size-16 place-items-center rounded-full bg-teal-300 text-slate-950"
              >
                <Check className="size-8" />
              </motion.span>
              <h1 className="mt-6 text-2xl font-semibold text-white">Your request is with the right people</h1>
              <p className="mx-auto mt-2 max-w-md text-slate-400">
                {chosenDepartments.map((department) => department.name).join(' and ')} will reply{' '}
                {RESPONSE_TIME[urgency]}. You'll see each update here as it happens.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to="/student/requests" className={buttonClass()}>
                  Track my requests
                </Link>
                <Link to="/student" className={buttonClass('ghost')}>
                  Back to home
                </Link>
              </div>
            </Card>
          </Step>
        )}
      </AnimatePresence>
    </Page>
  );
}
