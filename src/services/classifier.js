const KEYWORDS = {
  academic:
    'exams?|marks|grades?|cgpa|attendance|assignments?|courses?|class(es)?|lectures?|stud(y|ies|ying)|syllabus|' +
    'backlog|semester|professor|faculty|fail(ing)?|concentrate|padhai|project|quiz',
  wellbeing:
    'stress(ed)?|anxious|anxiety|depressed|sad|lonely|low|overwhelmed|panic|sleep|cry(ing)?|motivation|burnout|' +
    'tension|hopeless|worried|pareshan|akela|udaas|homesick|alone|counsell?ing|left out',
  financial: 'fees?|money|financial|scholarship|loan|pay|afford|rent|stipend|debt|funds|payment|paisa|paise|kharcha',
  technical: 'wi-?fi|internet|portal|login|password|emails?|laptop|software|lms|network|account|website|erp|locked|app',
  personal_safety:
    'safe|unsafe|harass(ed|ment)?|bull(y|ying|ied)|ragging|threat(ened)?|hostel|roommate|abuse|stalking|warden|' +
    'family|home',
};

const PATTERNS = Object.fromEntries(
  Object.entries(KEYWORDS).map(([category, words]) => [category, new RegExp(`\\b(${words})\\b`, 'gi')]),
);

/** Returns the distinct keywords from one category that appear in the text. */
function findKeywords(text, category) {
  const matches = text.toLowerCase().match(PATTERNS[category]) ?? [];
  return [...new Set(matches)];
}

/** Keeps the first sentence of the text, cut to a readable length. */
function shortSummary(text) {
  const firstSentence = text.trim().split(/(?<=[.!?])\s/)[0];
  return firstSentence.length > 160 ? `${firstSentence.slice(0, 157)}...` : firstSentence;
}

/** Suggests categories by keyword match. Used when the language model is not available. */
export function classifyByKeywords(text) {
  const scored = Object.keys(KEYWORDS)
    .map((category) => ({ category, words: findKeywords(text, category) }))
    .filter((item) => item.words.length > 0)
    .sort((a, b) => b.words.length - a.words.length)
    .slice(0, 3);

  const suggestions = scored.length
    ? scored.map(({ category, words }) => ({ category, reason: `Mentions "${words.slice(0, 2).join('", "')}"` }))
    : [{ category: 'other', reason: 'No clear topic found, a person will review it' }];

  return {
    suggestions,
    summary: shortSummary(text),
    confidence: scored.length ? Math.min(0.9, 0.45 + 0.15 * scored[0].words.length) : 0.3,
    possibleSafetyConcern: false,
    source: 'fallback',
    model: null,
  };
}
