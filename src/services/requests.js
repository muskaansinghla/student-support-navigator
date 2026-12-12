import { supabase } from '../lib/supabase.js';

const STUDENT_FIELDS = `*,
  department:departments(name, location, hours),
  staff:profiles!support_requests_assigned_staff_id_fkey(full_name),
  case:support_cases(summary, original_text, preferred_contact, created_at)`;

/** Returns the data from a Supabase response or throws its error. */
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

/** Calls a database function by name. */
function rpc(name, args) {
  return supabase.rpc(name, args).then(unwrap);
}

/** Creates a case and one request per chosen department. */
export const submitCase = (submission) => rpc('submit_case', submission);

/** Moves a request to a new status. The database rejects moves that are not allowed. */
export const changeStatus = (id, status) => rpc('change_status', { p_request: id, p_status: status });

/** Posts a message on a request. Internal notes are only visible to staff. */
export const sendMessage = (id, body, internal = false) =>
  rpc('send_message', { p_request: id, p_body: body, p_internal: internal });

/** Changes urgency with a reason that is kept in the activity log. */
export const setUrgency = (id, urgency, reason) =>
  rpc('set_urgency', { p_request: id, p_urgency: urgency, p_reason: reason });

/** Sends a request to the department of another category. */
export const reassignRequest = (id, category, reason) =>
  rpc('reassign_request', { p_request: id, p_category: category, p_reason: reason });

/** Saves the next step shown to the student and the staff follow-up date. */
export const updatePlan = (id, plan) =>
  rpc('update_plan', {
    p_request: id,
    p_next_step: plan.nextStep,
    p_next_step_at: plan.nextStepAt || null,
    p_follow_up_at: plan.followUpAt || null,
  });

/** Returns the numbers shown on the staff Overview. */
export const fetchStats = () => rpc('request_stats');

/** Closes requests that stayed resolved for 7 days. */
export const closeStaleRequests = () => rpc('close_stale_requests');

/** Returns every request of the signed-in student. */
export const fetchMyRequests = () =>
  supabase.from('support_requests').select(STUDENT_FIELDS).order('updated_at', { ascending: false }).then(unwrap);

/** Returns one request of the signed-in student. */
export const fetchMyRequest = (id) =>
  supabase.from('support_requests').select(STUDENT_FIELDS).eq('id', id).single().then(unwrap);

/** Returns the requests a staff member is allowed to see. */
export const fetchStaffRequests = () =>
  supabase.from('staff_request_view').select('*').order('created_at', { ascending: false }).then(unwrap);

/** Returns one request as staff see it. */
export const fetchStaffRequest = (id) =>
  supabase.from('staff_request_view').select('*').eq('id', id).single().then(unwrap);

/** Returns the messages of a request, oldest first. */
export const fetchMessages = (id) =>
  supabase
    .from('request_messages')
    .select('*, author:profiles(full_name, role)')
    .eq('request_id', id)
    .order('created_at')
    .then(unwrap);

/** Returns the activity log of a request, oldest first. */
export const fetchActivity = (id) =>
  supabase
    .from('request_activity')
    .select('*, actor:profiles(full_name)')
    .eq('request_id', id)
    .order('created_at')
    .then(unwrap);

/** Returns the rating left on a request, if any. */
export const fetchFeedback = (id) =>
  supabase.from('request_feedback').select('*').eq('request_id', id).maybeSingle().then(unwrap);

/** Saves the student's rating for a closed request. */
export const rateRequest = (id, rating, comment) =>
  supabase.from('request_feedback').insert({ request_id: id, rating, comment }).then(unwrap);

/** Returns all support departments. */
export const fetchDepartments = () => supabase.from('departments').select('*').order('name').then(unwrap);

/** Returns self-help guides grouped by category order. */
export const fetchResources = () => supabase.from('resources').select('*').order('category').then(unwrap);

/** Returns the 20 latest notifications of the signed-in user. */
export const fetchNotifications = () =>
  supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(20).then(unwrap);

/** Marks every unread notification of the user as read. */
export const markNotificationsRead = (userId) =>
  supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null)
    .then(unwrap);
