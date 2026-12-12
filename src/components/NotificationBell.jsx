import { AnimatePresence, motion } from 'motion/react';
import { Bell } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { useRealtime } from '../hooks/useRealtime.js';
import { timeAgo } from '../lib/format.js';
import { fetchNotifications, markNotificationsRead } from '../services/requests.js';

/** Bell with unread count and a dropdown of the latest updates. */
export default function NotificationBell() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { data, reload } = useLoad(fetchNotifications);
  const items = data ?? [];
  useRealtime('notifications', `user_id=eq.${profile.id}`, reload);

  const unread = items.filter((item) => !item.read_at).length;
  const base = profile.role === 'student' ? '/student/requests' : '/staff/requests';

  /** Opens or closes the list and marks everything as read when opening. */
  function toggle() {
    setOpen(!open);
    if (!open && unread) markNotificationsRead(profile.id).then(reload);
  }

  return (
    <div className="relative">
      <button
        onClick={toggle}
        aria-label={`Notifications, ${unread} unread`}
        className="relative grid size-9 place-items-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-teal-300 text-[10px] font-bold text-slate-950">
            {unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl bg-slate-900 shadow-2xl ring-1 ring-white/10"
          >
            <p className="border-b border-white/5 px-4 py-3 text-sm font-medium text-white">Updates</p>
            {!items.length && <p className="px-4 py-6 text-center text-sm text-slate-400">Nothing new yet.</p>}
            <ul className="max-h-80 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => {
                      setOpen(false);
                      navigate(`${base}/${item.request_id}`);
                    }}
                    className="w-full px-4 py-3 text-left transition hover:bg-white/5"
                  >
                    <span className="block text-sm text-slate-200">{item.message}</span>
                    <span className="text-xs text-slate-500">{timeAgo(item.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
