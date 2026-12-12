// Compares the language model and the keyword fallback on tests/cases.json.
// Usage: npm run evaluate   (Ollama must be running)
import { readFile } from 'node:fs/promises';
import { classifyWithModel, MODEL } from '../src/services/ai.js';
import { classifyByKeywords } from '../src/services/classifier.js';

const cases = JSON.parse(await readFile(new URL('../tests/cases.json', import.meta.url)));

/** True when the first suggested category is one of the expected ones. */
function isCorrect(result, expected) {
  return expected.includes(result.suggestions[0].category);
}

/** Runs one classifier over all cases. Failed calls (for example Ollama not running) count as wrong. */
async function score(name, classify) {
  let correct = 0;
  let failed = 0;
  const started = Date.now();
  for (const item of cases) {
    try {
      if (isCorrect(await classify(item.text), item.expected)) correct += 1;
    } catch {
      failed += 1;
    }
  }
  const seconds = (Date.now() - started) / 1000 / cases.length;
  return { name, accuracy: `${Math.round((correct / cases.length) * 100)}%`, failed, avgSeconds: seconds.toFixed(2) };
}

console.table([
  await score(`Model (${MODEL})`, (text) => classifyWithModel(text, 'http://localhost:11434')),
  await score('Keyword fallback', async (text) => classifyByKeywords(text)),
]);
