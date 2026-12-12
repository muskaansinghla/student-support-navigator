import { Lock, SendHorizontal } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { useRealtime } from '../hooks/useRealtime.js';
import { timeAgo } from '../lib/format.js';
import { fetchMessages, sendMessage } from '../services/requests.js';
import { Button } from './ui.jsx';
import { inputClass } from '../lib/styles.js';

/** Returns the bubble style for a message based on who wrote it. */
function bubbleClass(message, mine) {
  if (message.is_internal) return 'border border-dashed border-amber-300/30 bg-amber-400/[0.06]';
  return mine ? 'ml-auto bg-teal-400/[0.12] ring-1 ring-teal-300/20' : 'bg-white/[0.05] ring-1 ring-white/10';
}

/** Message thread for a request. Staff can also write internal notes. */
export default function Messages({ requestId, allowInternal = false, disabled = false }) {
  const { profile } = useAuth();
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const { data: messages, reload } = useLoad(() => fetchMessages(requestId), [requestId]);
  useRealtime('request_messages', `request_id=eq.${requestId}`, reload);

  /** Sends the typed message and clears the box. */
  async function handleSend(event) {
    event.preventDefault();
    setSending(true);
    try {
      await sendMessage(requestId, body, internal);
      setBody('');
      reload();
    } catch {
      toast.error('Message could not be sent.');
    }
    setSending(false);
  }

  return (
    <div>
      <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
        {messages?.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No messages yet.</p>}
        {messages?.map((message) => {
          const mine = message.author_id === profile.id;
          return (
            <div key={message.id} className={`max-w-[85%] rounded-2xl px-4 py-3 ${bubbleClass(message, mine)}`}>
              <p className="mb-1 flex items-center gap-1.5 text-xs text-slate-400">
                {message.is_internal && <Lock className="size-3 text-amber-300" />}
                {mine ? 'You' : message.author.full_name}
                {message.is_internal && ' · internal note'}
                <span className="text-slate-600">· {timeAgo(message.created_at)}</span>
              </p>
              <p className="text-sm whitespace-pre-wrap text-slate-100">{message.body}</p>
            </div>
          );
        })}
      </div>

      {!disabled && (
        <form onSubmit={handleSend} className="mt-4 space-y-3">
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={2}
            maxLength={2000}
            placeholder={internal ? 'Note for staff only...' : 'Write a message...'}
            className={inputClass}
          />
          <div className="flex items-center justify-between gap-3">
            {allowInternal ? (
              <label className="flex items-center gap-2 text-sm text-slate-400">
                <input
                  type="checkbox"
                  checked={internal}
                  onChange={(event) => setInternal(event.target.checked)}
                  className="accent-amber-300"
                />
                Internal note
              </label>
            ) : (
              <span />
            )}
            <Button type="submit" loading={sending} disabled={!body.trim()}>
              <SendHorizontal className="size-4" />
              Send
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
