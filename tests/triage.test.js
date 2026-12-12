import { describe, expect, it } from 'vitest';
import cases from './cases.json';
import { parseModelReply } from '../src/services/ai.js';
import { classifyByKeywords } from '../src/services/classifier.js';
import { hasSafetyConcern } from '../src/services/safety.js';
import { buildSubmission, getUrgency, needsReview } from '../src/services/triage.js';

const analysis = (categories, confidence = 0.8) => ({
  suggestions: categories.map((category) => ({ category, reason: 'test' })),
  summary: 'Test summary',
  confidence,
  possibleSafetyConcern: false,
  source: 'llm',
  model: 'test',
});

describe('safety rules', () => {
  it('catches every safety case in the test set', () => {
    cases.filter((item) => item.safety).forEach((item) => expect(hasSafetyConcern(item.text), item.text).toBe(true));
  });

  it('does not flag ordinary requests', () => {
    expect(hasSafetyConcern('My Wi-Fi is not working in the hostel')).toBe(false);
    expect(hasSafetyConcern('I feel stressed about exams')).toBe(false);
  });
});

describe('keyword classifier', () => {
  it('finds both categories in the main demo case', () => {
    const result = classifyByKeywords('I am struggling with my studies because of financial problems.');
    expect(result.suggestions.map((item) => item.category).sort()).toEqual(['academic', 'financial']);
  });

  it('does not read "feel" as "fee"', () => {
    const result = classifyByKeywords('I feel lonely most evenings');
    expect(result.suggestions.map((item) => item.category)).toEqual(['wellbeing']);
  });

  it('falls back to other with low confidence', () => {
    const result = classifyByKeywords('Where is the lost and found office?');
    expect(result.suggestions[0].category).toBe('other');
    expect(result.confidence).toBeLessThan(0.6);
  });
});

describe('urgency and review', () => {
  it('sets urgency from safety and time words', () => {
    expect(getUrgency('I do not feel safe here', false)).toBe('urgent');
    expect(getUrgency('My exam form deadline is tomorrow', false)).toBe('priority');
    expect(getUrgency('Wi-Fi is slow in the library', true)).toBe('priority');
    expect(getUrgency('Wi-Fi is slow in the library', false)).toBe('routine');
  });

  it('sends unclear or sensitive requests to review', () => {
    const base = { text: 'Wi-Fi is slow', categories: ['technical'], confidence: 0.8, possibleSafetyConcern: false };
    expect(needsReview(base)).toBe(false);
    expect(needsReview({ ...base, confidence: 0.4 })).toBe(true);
    expect(needsReview({ ...base, categories: ['other'] })).toBe(true);
    expect(needsReview({ ...base, possibleSafetyConcern: true })).toBe(true);
  });

  it('records when the student changes the suggestion', () => {
    const input = {
      text: 'Fees are due and I am behind in class',
      summary: 'Fees due',
      timeSensitive: false,
      contact: 'chat',
    };
    expect(buildSubmission({ ...input, categories: ['financial'], analysis: analysis(['financial']) }).p_override).toBe(
      false,
    );
    expect(buildSubmission({ ...input, categories: ['academic'], analysis: analysis(['financial']) }).p_override).toBe(
      true,
    );
  });
});

describe('model reply check', () => {
  const reply = {
    suggestions: [
      { category: 'financial', reason: 'Fee problem' },
      { category: 'financial', reason: 'Duplicate' },
    ],
    summary: 'Student cannot pay the fee.',
    confidence: 0.85,
    possible_safety_concern: false,
  };

  it('accepts a valid reply and removes duplicates', () => {
    const result = parseModelReply(JSON.stringify(reply));
    expect(result.suggestions).toHaveLength(1);
    expect(result.source).toBe('llm');
  });

  it('rejects unknown categories and broken JSON', () => {
    const bad = { ...reply, suggestions: [{ category: 'sports', reason: 'x' }] };
    expect(() => parseModelReply(JSON.stringify(bad))).toThrow();
    expect(() => parseModelReply('not json')).toThrow();
  });
});
