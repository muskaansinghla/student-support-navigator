// Creates demo accounts and a few sample requests.
// Usage: npm run seed   (needs SUPABASE_SERVICE_ROLE_KEY in .env)
import { createClient } from '@supabase/supabase-js';

const PASSWORD = 'Demo@2026';

const ACCOUNTS = [
  { email: 'ananya@demo.edu', name: 'Ananya Rao', role: 'student', course: 'B.Tech CSE, 2nd year' },
  { email: 'rahul@demo.edu', name: 'Rahul Mehta', role: 'student', course: 'BBA, 1st year' },
  { email: 'priya@demo.edu', name: 'Priya Sharma', role: 'student', course: 'B.Des, 3rd year' },
  { email: 'advisor@demo.edu', name: 'Arjun Sethi', role: 'staff', category: 'academic' },
  { email: 'counsellor@demo.edu', name: 'Dr. Meera Iyer', role: 'staff', category: 'wellbeing' },
  { email: 'finaid@demo.edu', name: 'Neha Kapoor', role: 'staff', category: 'financial' },
  { email: 'support@demo.edu', name: 'Vikram Rao', role: 'staff', category: 'personal_safety' },
  { email: 'itsupport@demo.edu', name: 'Rohan Das', role: 'staff', category: 'technical' },
  { email: 'coordinator@demo.edu', name: 'Kavya Nair', role: 'coordinator', category: 'other' },
];

const SAMPLES = [
  {
    email: 'rahul@demo.edu',
    text: 'My scholarship money has not been credited yet and my hostel rent is due this week.',
    summary: 'Scholarship not credited and hostel rent is due this week.',
    categories: ['financial'],
    urgency: 'priority',
  },
  {
    email: 'rahul@demo.edu',
    text: 'The Wi-Fi in block C hostel has not worked for two days and I cannot submit assignments.',
    summary: 'Hostel Wi-Fi down for two days, blocking assignment submissions.',
    categories: ['technical'],
    urgency: 'routine',
  },
  {
    email: 'priya@demo.edu',
    text: 'I have been feeling very low since the semester started and my attendance is dropping.',
    summary: 'Feeling low since the semester began, attendance is dropping.',
    categories: ['wellbeing', 'academic'],
    urgency: 'routine',
  },
  {
    email: 'priya@demo.edu',
    text: 'How do I apply for the merit scholarship? The form on the portal is confusing.',
    summary: 'Needs help applying for the merit scholarship.',
    categories: ['financial'],
    urgency: 'routine',
  },
];

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

/** Throws with a readable message when a Supabase call fails. */
function check({ data, error }, step) {
  if (error) throw new Error(`${step}: ${error.message}`);
  return data;
}

/** Returns the auth user id for an email, creating the user if needed. */
async function ensureUser(email) {
  const { data, error } = await supabase.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (!error) return data.user.id;
  const { users } = check(await supabase.auth.admin.listUsers({ perPage: 1000 }), 'List users');
  const existing = users.find((user) => user.email === email);
  if (!existing) throw new Error(`Create ${email}: ${error.message}`);
  return existing.id;
}

/** Creates every demo account and its profile. Returns a map of email to user id. */
async function seedAccounts(departments) {
  const ids = {};
  for (const account of ACCOUNTS) {
    ids[account.email] = await ensureUser(account.email);
    const profile = {
      id: ids[account.email],
      full_name: account.name,
      email: account.email,
      role: account.role,
      course: account.course ?? null,
      department_id: departments[account.category] ?? null,
    };
    check(await supabase.from('profiles').upsert(profile), `Profile ${account.email}`);
    console.log(`  ${account.email}`);
  }
  return ids;
}

/** Inserts one sample case with a request per category. */
async function seedCase(sample, studentId, departments) {
  const caseRow = check(
    await supabase
      .from('support_cases')
      .insert({
        student_id: studentId,
        original_text: sample.text,
        summary: sample.summary,
        categories: sample.categories,
        urgency: sample.urgency,
        ai_source: 'llm',
        ai_model: 'qwen2.5:3b',
        ai_confidence: 0.85,
      })
      .select()
      .single(),
    'Sample case',
  );
  const hours = sample.urgency === 'priority' ? 24 : 72;
  const requests = sample.categories.map((category) => ({
    case_id: caseRow.id,
    department_id: departments[category],
    category,
    status: 'assigned',
    urgency: sample.urgency,
    due_at: new Date(Date.now() + hours * 3600 * 1000).toISOString(),
  }));
  const rows = check(await supabase.from('support_requests').insert(requests).select('id'), 'Sample requests');
  const activity = rows.map((row) => ({ request_id: row.id, actor_id: studentId, action: 'Request submitted' }));
  check(await supabase.from('request_activity').insert(activity), 'Sample activity');
}

/** Runs the whole seed. Safe to run more than once. */
async function main() {
  const departmentRows = check(await supabase.from('departments').select('id, category'), 'Departments');
  const departments = Object.fromEntries(departmentRows.map((row) => [row.category, row.id]));

  console.log('Creating demo accounts...');
  const ids = await seedAccounts(departments);

  console.log('Adding sample requests...');
  const sampleStudents = [...new Set(SAMPLES.map((sample) => ids[sample.email]))];
  check(await supabase.from('support_cases').delete().in('student_id', sampleStudents), 'Clear old samples');
  for (const sample of SAMPLES) await seedCase(sample, ids[sample.email], departments);

  console.log(`Done. Every demo account uses the password ${PASSWORD}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
