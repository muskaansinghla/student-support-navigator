import { format, formatDistanceToNowStrict, isToday } from 'date-fns';

/** "5 minutes ago" style text for a timestamp. */
export function timeAgo(value) {
  return `${formatDistanceToNowStrict(new Date(value))} ago`;
}

/** "Mon, 14 Dec, 3:30 pm" style text for a timestamp. */
export function dateTime(value) {
  return format(new Date(value), 'EEE, d MMM, h:mm a');
}

/** True when nobody has accepted the request before its response target. */
export function isOverdue(request) {
  return ['submitted', 'assigned'].includes(request.status) && new Date(request.due_at) < new Date();
}

/** True when a staff follow-up is due today or earlier and the request is still open. */
export function isFollowUpDue(request) {
  if (!request.follow_up_at || ['resolved', 'closed'].includes(request.status)) return false;
  const date = new Date(request.follow_up_at);
  return date < new Date() || isToday(date);
}

/** Converts a timestamp to the value a datetime-local input expects. */
export function toInputValue(value) {
  return value ? format(new Date(value), "yyyy-MM-dd'T'HH:mm") : '';
}

/** First name from a full name. */
export function firstName(fullName = '') {
  return fullName.split(' ')[0];
}
