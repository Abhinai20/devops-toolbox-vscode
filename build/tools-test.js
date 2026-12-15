#!/usr/bin/env node
// Correctness harness: drives every one of the 36 tools in a real DOM and
// checks what they actually produce. `npm test` proves the document loads and
// switches panels; this proves the tools are right.
//
// Two tiers, deliberately:
//   RUNS    - the tool executes and replaces its idle placeholder. Catches a
//             tool that throws or silently does nothing. Applied to all 36.
//   CORRECT - the output contains a value that is verifiably right for the
//             input given. Only asserted where the right answer is not a
//             matter of wording, so a copy change does not fail the suite.
//
// Run with `npm run test:tools`.

const { loadWebview } = require('./dom');

const { window, doc, errors } = loadWebview();

let failures = 0;
let ran = 0;
function check(name, condition, detail) {
  if (condition) {
    console.log(`  ok   ${name}`);
  } else {
    failures++;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function set(id, value) {
  const el = doc.getElementById(id);
  if (!el) throw new Error(`no element #${id}`);
  if (el.tagName === 'SELECT') {
    el.value = value;
  } else if (el.type === 'checkbox') {
    el.checked = !!value;
  } else {
    el.value = value;
  }
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
  return el;
}

function click(id) {
  const el = doc.getElementById(id);
  if (!el) throw new Error(`no button #${id}`);
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function textOf(id) {
  const el = doc.getElementById(id);
  if (!el) throw new Error(`no output #${id}`);
  return (el.textContent || '').trim();
}

const { SPECS } = require('./tool-specs');

console.log('\nEvery tool runs');
const idle = {};
for (const spec of SPECS) {
  if (spec.out) idle[spec.id] = textOf(spec.out);
}

const correctness = [];

(async function drive() {
for (const spec of SPECS) {
  let error = null;
  try {
    for (const [id, value] of Object.entries(spec.inputs)) set(id, value);
    click(spec.button);
    // Some tools render asynchronously (Mermaid awaits a promise), so let the
    // microtask queue and any short timer drain before reading the output.
    await new Promise((r) => window.setTimeout(r, 30));
  } catch (e) {
    error = e.message;
  }

  const produced = spec.out ? textOf(spec.out) : '';
  // Default success is "the text output changed". A tool that renders markup
  // rather than text needs its own check - Mermaid emits an <svg>, which has
  // no textContent at all.
  const moved = spec.runs
    ? spec.runs(doc.getElementById(spec.out))
    : (spec.out ? produced !== idle[spec.id] && produced.length > 0 : !error);
  check(`${spec.id} runs`, !error && moved, error || (spec.out ? `output unchanged: "${produced.slice(0, 50)}"` : ''));
  if (!error && moved) ran++;

  if (spec.expect) correctness.push({ spec, produced });
}

console.log('\nOutput is correct');
for (const { spec, produced } of correctness) {
  let ok = false;
  try { ok = spec.expect(produced); } catch (e) { ok = false; }
  check(spec.id, ok, `got: ${JSON.stringify(produced.replace(/\s+/g, ' ').slice(0, 90))}`);
}

const skipped = SPECS.filter((s) => s.skipCorrect);
if (skipped.length) {
  console.log('\nNot asserted here');
  for (const s of skipped) console.log(`  skip ${s.id} — ${s.skipCorrect}`);
}

console.log('\nRuntime');
check('no errors logged while driving every tool', errors.length === 0, errors.slice(0, 3).join(' | '));

console.log(
  `\n${SPECS.length} tools driven, ${ran} produced output, ` +
  `${correctness.length} correctness assertions, ${failures} failure(s)\n`
);
process.exit(failures ? 1 : 0);
})();
