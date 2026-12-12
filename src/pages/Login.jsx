import { motion } from 'motion/react';
import { ArrowRight, Compass, HeartHandshake, Route, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { toast } from 'sonner';
import { Button, Card, Field } from '../components/ui.jsx';
import { inputClass } from '../lib/styles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { HOME_PATH } from '../lib/constants.js';

const DEMO_PASSWORD = 'Demo@2026';

const DEMO_ACCOUNTS = [
  { email: 'ananya@demo.edu', name: 'Ananya Rao', role: 'Student' },
  { email: 'finaid@demo.edu', name: 'Neha Kapoor', role: 'Financial Aid' },
  { email: 'advisor@demo.edu', name: 'Arjun Sethi', role: 'Academic Advisor' },
  { email: 'counsellor@demo.edu', name: 'Dr. Meera Iyer', role: 'Counselling' },
  { email: 'coordinator@demo.edu', name: 'Kavya Nair', role: 'Triage Coordinator' },
];

const POINTS = [
  { icon: Route, text: 'Describe the problem in your own words. We find the right team.' },
  { icon: HeartHandshake, text: 'A named person picks it up and tells you the next step.' },
  { icon: ShieldCheck, text: 'Only the teams you approve can read what you share.' },
];

/** Sign-in page with one-click demo accounts. */
export default function Login() {
  const { profile, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  if (profile) return <Navigate to={HOME_PATH[profile.role]} replace />;

  /** Signs in and shows a message if the details are wrong. */
  async function login(address, secret) {
    setBusy(true);
    try {
      await signIn(address, secret);
    } catch {
      toast.error('Email or password is incorrect.');
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_1fr]">
      <motion.section initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
        <div className="mb-8 flex items-center gap-2.5 font-semibold text-white">
          <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-teal-300 to-indigo-400 text-slate-950">
            <Compass className="size-5" />
          </span>
          Support Navigator
        </div>
        <h1 className="text-4xl leading-tight font-semibold text-balance tracking-tight text-white sm:text-5xl">
          From <span className="text-slate-400">“I need help”</span>
          <br />
          to{' '}
          <span className="bg-gradient-to-r from-teal-200 to-indigo-300 bg-clip-text text-transparent">
            “I've got the right help.”
          </span>
        </h1>
        <p className="mt-5 max-w-lg text-lg text-slate-400">
          Students shouldn't have to know which department can help them. Tell us what's going on and we'll take it from
          there.
        </p>
        <ul className="mt-8 space-y-4">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-slate-300">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/5 text-teal-200 ring-1 ring-white/10">
                <Icon className="size-4" />
              </span>
              <span className="pt-1">{text}</span>
            </li>
          ))}
        </ul>
      </motion.section>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
      >
        <Card className="p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white">Sign in</h2>
          <p className="mt-1 text-sm text-slate-400">Use your university email.</p>
          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              login(email, password);
            }}
          >
            <Field label="Email">
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
                placeholder="name@university.edu"
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={inputClass}
              />
            </Field>
            <Button type="submit" loading={busy} className="w-full">
              Sign in
            </Button>
          </form>

          <div className="mt-8">
            <p className="mb-3 text-xs font-medium tracking-wider text-slate-500 uppercase">Try a demo account</p>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  disabled={busy}
                  onClick={() => login(account.email, DEMO_PASSWORD)}
                  className="group flex items-center justify-between rounded-xl bg-white/[0.03] px-4 py-2.5 text-left ring-1 ring-white/5 transition hover:bg-white/[0.07] hover:ring-white/15"
                >
                  <span>
                    <span className="block text-sm text-slate-100">{account.name}</span>
                    <span className="block text-xs text-slate-500">{account.role}</span>
                  </span>
                  <ArrowRight className="size-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-teal-200" />
                </button>
              ))}
            </div>
          </div>
        </Card>
      </motion.div>
    </main>
  );
}
