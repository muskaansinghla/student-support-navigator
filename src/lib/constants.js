export const CATEGORIES = {
  academic: { label: 'Academic Support', hint: 'Studies, exams, attendance, courses' },
  wellbeing: { label: 'Mental Well-being', hint: 'Stress, mood, loneliness, motivation' },
  financial: { label: 'Financial Assistance', hint: 'Fees, scholarships, money worries' },
  personal_safety: { label: 'Personal / Safety Support', hint: 'Hostel, harassment, feeling unsafe' },
  technical: { label: 'Technical Support', hint: 'Portal, Wi-Fi, email, devices' },
  other: { label: 'Other / Not sure', hint: 'A person will decide where it goes' },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES);

export const STATUSES = {
  submitted: { label: 'Submitted', tone: 'bg-slate-400/15 text-slate-300 ring-slate-400/30' },
  assigned: { label: 'Assigned', tone: 'bg-sky-400/15 text-sky-300 ring-sky-400/30' },
  accepted: { label: 'Accepted', tone: 'bg-indigo-400/15 text-indigo-300 ring-indigo-400/30' },
  in_progress: { label: 'In Progress', tone: 'bg-amber-400/15 text-amber-300 ring-amber-400/30' },
  awaiting_student: { label: 'Awaiting Student', tone: 'bg-violet-400/15 text-violet-300 ring-violet-400/30' },
  resolved: { label: 'Resolved', tone: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30' },
  closed: { label: 'Closed', tone: 'bg-slate-500/10 text-slate-400 ring-slate-500/25' },
};

export const URGENCY = {
  routine: { label: 'Routine', tone: 'bg-slate-400/10 text-slate-300 ring-slate-400/25' },
  priority: { label: 'Priority', tone: 'bg-orange-400/15 text-orange-300 ring-orange-400/30' },
  urgent: { label: 'Urgent', tone: 'bg-rose-500/20 text-rose-300 ring-rose-400/40' },
};

export const RESPONSE_TIME = {
  urgent: 'within 1 hour',
  priority: 'within 24 hours',
  routine: 'within 3 days',
};

export const CONTACT_OPTIONS = {
  in_person: 'Meet in person',
  call: 'Phone call',
  chat: 'Message here',
};

export const OPEN_STATUSES = ['submitted', 'assigned', 'accepted', 'in_progress', 'awaiting_student'];

export const HELP_CONTACTS = [
  { name: 'Emergency services', detail: 'Police, fire, ambulance', number: '112' },
  { name: 'Tele-MANAS mental health helpline', detail: 'Free, 24x7, many Indian languages', number: '14416' },
  { name: 'Campus security', detail: 'Demo number, replace with your campus line', number: '0120-000-0000' },
];

export const HOME_PATH = {
  student: '/student',
  staff: '/staff',
  coordinator: '/staff',
  admin: '/staff',
};
