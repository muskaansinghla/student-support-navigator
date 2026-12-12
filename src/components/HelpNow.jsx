import { AnimatePresence, motion } from 'motion/react';
import { LifeBuoy, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { HELP_CONTACTS } from '../lib/constants.js';

/** List of emergency and helpline numbers that can be called with one tap. */
export function HelpPanel() {
  return (
    <ul className="space-y-2">
      {HELP_CONTACTS.map((contact) => (
        <li key={contact.number}>
          <a
            href={`tel:${contact.number}`}
            className="flex items-center gap-4 rounded-xl bg-white/[0.04] p-3.5 ring-1 ring-white/10 transition hover:bg-white/[0.08]"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-rose-400/15 text-rose-200">
              <Phone className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-white">{contact.name}</span>
              <span className="block text-xs text-slate-400">{contact.detail}</span>
            </span>
            <span className="font-semibold tracking-wide text-rose-200">{contact.number}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Header button that opens the help contacts in a dialog. */
export function HelpNowButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 ring-1 ring-rose-400/25 transition hover:bg-rose-500/20"
      >
        <LifeBuoy className="size-3.5" />
        Need help now?
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="help-title"
                className="w-full max-w-md rounded-3xl bg-slate-900 p-6 shadow-2xl ring-1 ring-white/10"
                initial={{ scale: 0.95, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 12 }}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-1 flex items-center justify-between">
                  <h2 id="help-title" className="text-lg font-semibold text-white">
                    You don't have to wait
                  </h2>
                  <button
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="rounded-lg p-1 text-slate-400 hover:text-white"
                  >
                    <X className="size-5" />
                  </button>
                </div>
                <p className="mb-5 text-sm text-slate-400">
                  If you or someone else is in danger, call one of these numbers now. This app is not an emergency
                  service.
                </p>
                <HelpPanel />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
