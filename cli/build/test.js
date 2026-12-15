#!/usr/bin/env node
// End-to-end checks on the published surface: the binary is spawned exactly as
// a user would run it, and its stdout is read.
//
// The tools themselves are already proven correct by ../build/tools-test.js
// against the same spec table, so this does not re-test 36 tools. It tests the
// things only the CLI can get wrong: argument parsing, stdin, the field-name
// mapping, exit codes, and the two tools that cannot produce text here.

const { spawnSync } = require('child_process');
const path = require('path');

const BIN = path.resolve(__dirname, '..', 'bin', 'devops-toolbox.js');

let failures = 0;

function run(args, stdin) {
  return spawnSync(process.execPath, [BIN, ...args], {
    input: stdin === undefined ? '' : stdin,
    encoding: 'utf8',
  });
}

function check(name, condition, detail) {
  if (condition) {
    console.log(`  ok   ${name}`);
  } else {
    failures++;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function expectOut(name, args, stdin, predicate) {
  const r = run(args, stdin);
  const out = (r.stdout || '').trim();
  check(name, r.status === 0 && predicate(out), `exit ${r.status}, output ${JSON.stringify(out.slice(0, 120))}`);
}

function expectFail(name, args, predicate) {
  const r = run(args, '');
  const err = (r.stderr || '').trim();
  check(name, r.status !== 0 && predicate(err), `exit ${r.status}, stderr ${JSON.stringify(err.slice(0, 120))}`);
}

console.log('\nArguments');
expectOut('a bare argument is the single input', ['cidr', '10.0.0.0/24'], '',
  (t) => /255\.255\.255\.0/.test(t) && /254/.test(t));
expectOut('--field value', ['regex', '--pattern', '\\d+', '--flags', 'g', '--text', 'abc 123 def 45'], '',
  (t) => /123/.test(t) && /45/.test(t));
expectOut('--field=value', ['subnetplanner', '--cidr=10.0.0.0/16', '--prefix=24'], '',
  (t) => /10\.0\.1\.0\/24/.test(t));
expectOut('a multi-word bare argument stays one value', ['cron', '0', '9', '*', '*', '1-5'], '',
  (t) => /9/.test(t) && /(mon|weekday)/i.test(t));

console.log('\nStdin');
expectOut('stdin fills a single-input tool', ['jsonyaml'], '{"name":"web","port":8080}',
  (t) => /name:\s*web/.test(t));
expectOut('a trailing newline is not part of the input', ['chmod'], '755\n',
  (t) => /rwxr-xr-x/.test(t));
expectOut('an argument wins over stdin', ['chmod', '644'], '755\n',
  (t) => /rw-r--r--/.test(t));

console.log('\nDiscovery');
expectOut('list names every tool in the table', ['list'], '', (t) => {
  const { SPECS } = require(path.resolve(__dirname, '..', '..', 'build', 'tool-specs.js'));
  return SPECS.every((s) => new RegExp(`\\b${s.id}\\b`).test(t));
});
expectOut('help shows the fields a tool takes', ['regex', '--help'], '',
  (t) => /--pattern/.test(t) && /--flags/.test(t) && /--text/.test(t));
expectOut('no arguments prints usage rather than failing', [], '',
  (t) => /devops-toolbox <tool>/.test(t));

console.log('\nRefusals');
expectFail('an unknown tool is an error', ['nosuchtool'], (t) => /no tool called/.test(t));
expectFail('a near miss suggests the real name', ['cidrx'], (t) => /did you mean/i.test(t) && /cidr/.test(t));
expectFail('an unknown field is an error, not ignored', ['regex', '--patern', 'x'],
  (t) => /no field --patern/.test(t) && /--pattern/.test(t));
expectFail('a bare argument to a multi-field tool is refused', ['regex', 'justtext'],
  (t) => /named fields/.test(t));
expectFail('a missing input is an error with the example', ['chmod'], (t) => /needs input/.test(t));
expectFail('the download-only tool says so', ['md2word', '# Title'], (t) => /file download/.test(t));

console.log(`\n${failures} failure(s)`);
process.exit(failures ? 1 : 0);
