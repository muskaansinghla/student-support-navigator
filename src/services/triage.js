import { hasSafetyConcern } from './safety.js';

const TIME_WORDS = /\b(today|tonight|tomorrow|deadline|due|asap|urgent|aaj|kal)\b/i;
const REVIEW_CONFIDENCE = 0.6;

/** Picks the urgency level. Safety always wins and time pressure raises it to priority. */
export function getUrgency(text, timeSensitive) {
  if (hasSafetyConcern(text)) return 'urgent';
  if (timeSensitive || TIME_WORDS.test(text)) return 'priority';
  return 'routine';
}

/** Decides whether a coordinator must check the request before it reaches a department. */
export function needsReview({ text, categories, confidence, possibleSafetyConcern }) {
  return (
    hasSafetyConcern(text) ||
    possibleSafetyConcern ||
    confidence < REVIEW_CONFIDENCE ||
    categories.length > 2 ||
    categories.includes('other')
  );
}

/** Builds the arguments for the submit_case database function from the student's choices. */
export function buildSubmission({ text, summary, categories, analysis, timeSensitive, contact }) {
  const suggested = analysis.suggestions.map((item) => item.category);
  const changed = suggested.length !== categories.length || suggested.some((item) => !categories.includes(item));

  return {
    p_text: text.trim(),
    p_summary: summary.trim(),
    p_categories: categories,
    p_urgency: getUrgency(text, timeSensitive),
    p_safety: hasSafetyConcern(text),
    p_review: needsReview({ text, categories, ...analysis }),
    p_ai_source: analysis.source,
    p_ai_model: analysis.model,
    p_confidence: Number(analysis.confidence.toFixed(2)),
    p_override: changed,
    p_contact: contact,
  };
}
