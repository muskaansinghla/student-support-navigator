// Scores the language model and the keyword fallback on tests/cases.json.
// Usage: npm run evaluate   (Ollama must be running with the model pulled)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { CATEGORY_KEYS } from '../src/lib/constants.js';
import { classifyWithModel, MODEL } from '../src/services/ai.js';
import { classifyByKeywords } from '../src/services/classifier.js';
import { hasSafetyConcern } from '../src/services/safety.js';

const OLLAMA_URL = 'http://localhost:11434';
const cases = JSON.parse(await readFile(new URL('../tests/cases.json', import.meta.url)));

/** Stops early with a clear message when Ollama or the model is missing. */
async function checkOllama() {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(3000) });
    const { models } = await response.json();
    if (models.some((model) => model.name === MODEL)) return;
    console.error(`Model ${MODEL} not found. Run: ollama pull ${MODEL}`);
  } catch {
    console.error('Ollama is not running on localhost:11434. Start Ollama and try again.');
  }
  process.exit(1);
}

/** Runs one classifier on every case and keeps the prediction, safety flag and time taken. */
async function runAll(classify, safetyCheck) {
  const results = [];
  for (const item of cases) {
    const started = performance.now();
    let output = null;
    try {
      output = await classify(item.text);
    } catch {
      // Invalid or late replies are scored as misses.
    }
    results.push({
      item,
      predicted: output ? output.suggestions.map((suggestion) => suggestion.category) : [],
      flagged: safetyCheck(item.text, output),
      ms: performance.now() - started,
    });
  }
  return results;
}

/** Precision, recall and F1 for one category over all cases. */
function categoryScores(results, category) {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  for (const { item, predicted } of results) {
    const isPredicted = predicted.includes(category);
    const isExpected = item.expected.includes(category);
    if (isPredicted && isExpected) tp += 1;
    else if (isPredicted) fp += 1;
    else if (isExpected) fn += 1;
  }
  const precision = tp / (tp + fp) || 0;
  const recall = tp / (tp + fn) || 0;
  const f1 = (2 * precision * recall) / (precision + recall) || 0;
  return { precision, recall, f1 };
}

/** Rows are the expected category, columns the first suggestion. A correct second category counts as correct. */
function confusionMatrix(results) {
  const matrix = CATEGORY_KEYS.map(() => CATEGORY_KEYS.map(() => 0));
  for (const { item, predicted } of results) {
    if (!predicted.length) continue;
    const truth = item.expected.includes(predicted[0]) ? predicted[0] : item.expected[0];
    matrix[CATEGORY_KEYS.indexOf(truth)][CATEGORY_KEYS.indexOf(predicted[0])] += 1;
  }
  return matrix;
}

/** All six metrics for one method. */
function summarize(name, results) {
  const total = results.length;
  const top1 = results.filter(({ item, predicted }) => item.expected.includes(predicted[0])).length;
  const exact = results.filter(
    ({ item, predicted }) =>
      predicted.length === item.expected.length && predicted.every((category) => item.expected.includes(category)),
  ).length;
  const perCategory = Object.fromEntries(CATEGORY_KEYS.map((key) => [key, categoryScores(results, key)]));
  const safetyCases = results.filter(({ item }) => item.safety);
  const normalCases = results.filter(({ item }) => !item.safety);

  return {
    method: name,
    cases: total,
    top1Correct: top1,
    top1Accuracy: top1 / total,
    exactCorrect: exact,
    exactMatch: exact / total,
    macroF1: CATEGORY_KEYS.reduce((sum, key) => sum + perCategory[key].f1, 0) / CATEGORY_KEYS.length,
    perCategory,
    confusionMatrix: confusionMatrix(results),
    safetyCaught: safetyCases.filter((result) => result.flagged).length,
    safetyTotal: safetyCases.length,
    falseAlarms: normalCases.filter((result) => result.flagged).length,
    normalTotal: normalCases.length,
    validOutputs: results.filter((result) => result.predicted.length).length,
    avgMs: results.reduce((sum, result) => sum + result.ms, 0) / total,
  };
}

/** One readable line per metric for the console. */
function printSummary(summary) {
  const pct = (value) => `${(value * 100).toFixed(1)}%`;
  console.log(`\n${summary.method}`);
  console.log(`  Top-1 accuracy   ${pct(summary.top1Accuracy)} (${summary.top1Correct}/${summary.cases})`);
  console.log(`  Exact match      ${pct(summary.exactMatch)} (${summary.exactCorrect}/${summary.cases})`);
  console.log(`  Macro F1         ${summary.macroF1.toFixed(2)}`);
  console.log(`  Safety recall    ${summary.safetyCaught}/${summary.safetyTotal}`);
  console.log(`  False alarms     ${summary.falseAlarms}/${summary.normalTotal}`);
  console.log(`  Valid outputs    ${summary.validOutputs}/${summary.cases}`);
  console.log(`  Avg time         ${summary.avgMs.toFixed(1)} ms`);
}

await checkOllama();
console.log(`Warming up ${MODEL}...`);
await classifyWithModel('Warm-up message to load the model.', OLLAMA_URL).catch(() => {});
console.log(`Scoring ${cases.length} cases. This takes a few minutes.`);

const model = summarize(
  `AI model (${MODEL})`,
  await runAll(
    (text) => classifyWithModel(text, OLLAMA_URL),
    (_text, output) => Boolean(output?.possibleSafetyConcern),
  ),
);
const keywords = summarize(
  'Keyword classifier + safety rules',
  await runAll(async (text) => classifyByKeywords(text), hasSafetyConcern),
);

printSummary(model);
printSummary(keywords);

await mkdir(new URL('../docs/eval/', import.meta.url), { recursive: true });
await writeFile(new URL('../docs/eval/results.json', import.meta.url), JSON.stringify({ model, keywords }, null, 2));
console.log('\nSaved full results to docs/eval/results.json');
