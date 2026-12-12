const SAFETY_PATTERNS = [
  /\b(kill|hurt|harm)(ing)? (my ?self|myself)\b/i,
  /\bsuicid/i,
  /\bself[- ]?harm/i,
  /\bwant to die\b/i,
  /\bend (it all|my life)\b/i,
  /\bno reason to live\b/i,
  /\b(not|don'?t|do not) feel safe\b/i,
  /\bunsafe\b/i,
  /\b(threaten(ed|ing)?|stalk(ed|ing)?|assault(ed)?|abus(e|ed|ive))\b/i,
  /\b(harass(ed|ing|ment)?)\b/i,
  /\b(following|followed) me\b/i,
  /\b(mar jaun|marna chahta|marna chahti|jeena nahi)\b/i,
];

/** Returns true when the text matches any phrase that needs a person to look at it right away. */
export function hasSafetyConcern(text) {
  return SAFETY_PATTERNS.some((pattern) => pattern.test(text));
}
