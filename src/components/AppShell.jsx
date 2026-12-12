import { BookOpen, Compass, House, Inbox, LayoutDashboard, ListChecks, LogOut, MessageCirclePlus } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { HelpNowButton } from './HelpNow.jsx';
import NotificationBell from './NotificationBell.jsx';

const NAV = {
  student: [
    { to: '/student', label: 'Home', icon: House, end: true },
    { to: '/student/new', label: 'Get Support', icon: MessageCirclePlus },
    { to: '/student/requests', label: 'My Requests', icon: ListChecks },
    { to: '/student/resources', label: 'Resources', icon: BookOpen },
  ],
  staff: [
    { to: '/staff', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/staff/requests', label: 'Queue', icon: Inbox },
  ],
};

/** Returns the Tailwind classes for a nav link in its active or idle state. */
function linkClass({ isActive }) {
  return `flex items-center gap-2 rounded-full px-3.5 py-2 text-sm transition ${
    isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'
  }`;
}

/** Header, mobile tab bar and page outlet shared by every signed-in page. */
export default function AppShell() {
  const { profile, signOut } = useAuth();
  const isStudent = profile.role === 'student';
  const items = NAV[isStudent ? 'student' : 'staff'];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <NavLink to={items[0].to} className="flex items-center gap-2 font-semibold text-white">
            <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-teal-300 to-indigo-400 text-slate-950">
              <Compass className="size-4.5" />
            </span>
            <span className="hidden sm:inline">Support Navigator</span>
          </NavLink>

          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {isStudent && <HelpNowButton />}
            <NotificationBell />
            <div className="hidden text-right leading-tight lg:block">
              <p className="text-sm text-white">{profile.full_name}</p>
              <p className="text-xs text-slate-500 capitalize">{profile.role}</p>
            </div>
            <button
              onClick={signOut}
              aria-label="Sign out"
              className="grid size-9 place-items-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <Outlet />

      <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-2xl border border-white/10 bg-slate-900/80 p-1.5 backdrop-blur-xl md:hidden">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] transition ${
                isActive ? 'bg-white/10 text-teal-200' : 'text-slate-400'
              }`
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
