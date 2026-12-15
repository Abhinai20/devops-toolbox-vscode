#!/usr/bin/env node
// The DevOps Toolbox as a command line tool.
//
// Every tool here is the SAME code that runs on the website and in the editor
// extension: the built webview document is loaded in jsdom, the tool's fields
// are filled, its button is clicked, and whatever it wrote is printed. There is
// no second implementation of any tool to drift out of step with the first.
//
//   devops-toolbox list
//   devops-toolbox cidr 10.0.0.0/24
//   echo '{"a":1}' | devops-toolbox jsonyaml
//   devops-toolbox regex --pattern '\d+' --flags g --text 'abc 123'
//
// Nothing is uploaded. There is no network call in here at all - the same
// promise the website makes, and why the one tool that called a remote API was
// cut from this build rather than shipped quietly.

const fs = require('fs');
const path = require('path');

// Packed for npm, the runtime files sit under runtime/. Working in the repo,
// they are the extension's own - so the CLI always runs the current build
// rather than a copy someone forgot to refresh.
const PACKED = path.resolve(__dirname, '..', 'runtime');
const BASE = fs.existsSync(PACKED) ? PACKED : path.resolve(__dirname, '..', '..');

const { loadWebview } = require(path.join(BASE, 'build', 'dom.js'));
const { SPECS } = require(path.join(BASE, 'build', 'tool-specs.js'));
const TOOLS = require(path.join(BASE, 'media', 'tools.json'));

const VERSION = require('../package.json').version;

const labels = new Map(TOOLS.map((t) => [t.id, t]));

// A field's CLI name is its element id with the tool's prefix taken off:
// `regex-pattern` is `--pattern`. Verified collision-free across all 36 tools.
function fieldName(id) {
  return id.slice(id.indexOf('-') + 1);
}

function specFor(id) {
  return SPECS.find((s) => s.id === id);
}

function die(msg, code = 1) {
  process.stderr.write(msg + '\n');
  process.exit(code);
}

function firstLine(value) {
  return String(value).split('\n')[0];
}

function listTools() {
  const byCategory = new Map();
  for (const spec of SPECS) {
    const meta = labels.get(spec.id) || { label: spec.id, category: 'Other' };
    if (!byCategory.has(meta.category)) byCategory.set(meta.category, []);
    byCategory.get(meta.category).push({ id: spec.id, label: meta.label });
  }
  const width = Math.max(...SPECS.map((s) => s.id.length));
  const out = [];
  for (const [category, tools] of byCategory) {
    out.push('\n' + category);
    for (const t of tools) out.push('  ' + t.id.padEnd(width) + '  ' + t.label);
  }
  return out.join('\n');
}

function usage() {
  return [
    'DevOps Toolbox ' + VERSION + ' - 36 tools, entirely offline.',
    '',
    '  devops-toolbox <tool> [input]        run a tool on an argument or on stdin',
    '  devops-toolbox <tool> --help         what fields that tool takes',
    '  devops-toolbox list                  every tool',
    '',
    'Examples',
    '  devops-toolbox cidr 10.0.0.0/24',
    '  devops-toolbox jwt <token>',
    '  cat deploy.yaml | devops-toolbox k8slint',
    "  devops-toolbox regex --pattern '\\d+' --flags g --text 'abc 123 def'",
    listTools(),
    '',
  ].join('\n');
}

function toolHelp(spec) {
  const meta = labels.get(spec.id) || { label: spec.id };
  const fields = Object.keys(spec.inputs || {});
  const lines = [spec.id + ' - ' + meta.label, ''];
  if (!fields.length) {
    lines.push('Takes no input.');
  } else if (fields.length === 1) {
    lines.push('Takes one input, as an argument or on stdin:');
    lines.push('  devops-toolbox ' + spec.id + ' ' + JSON.stringify(firstLine(spec.inputs[fields[0]])));
  } else {
    lines.push('Fields:');
    const width = Math.max(...fields.map((f) => fieldName(f).length));
    for (const f of fields) {
      lines.push('  --' + fieldName(f).padEnd(width) + '  e.g. ' + JSON.stringify(firstLine(spec.inputs[f])));
    }
    const args = fields
      .map((f) => '--' + fieldName(f) + ' ' + JSON.stringify(firstLine(spec.inputs[f])))
      .join(' ');
    lines.push('', 'Example:', '  devops-toolbox ' + spec.id + ' ' + args);
  }
  return lines.join('\n');
}

// --name value and --name=value both work; a bare argument is the tool's single
// input. Anything left over is a typo worth stopping on rather than ignoring.
function parseArgs(spec, argv) {
  const fields = Object.keys(spec.inputs || {});
  const byName = new Map(fields.map((f) => [fieldName(f), f]));
  const values = {};
  const loose = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      loose.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const name = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
    const id = byName.get(name);
    if (!id) {
      const known = [...byName.keys()].map((n) => '--' + n).join(', ') || 'none';
      die(spec.id + ' has no field --' + name + '. It takes: ' + known);
    }
    values[id] = eq === -1 ? argv[++i] : arg.slice(eq + 1);
    if (values[id] === undefined) die('--' + name + ' needs a value');
  }

  if (loose.length) {
    if (fields.length !== 1) {
      die(spec.id + ' takes named fields, not a bare argument. Try: devops-toolbox ' + spec.id + ' --help');
    }
    values[fields[0]] = loose.join(' ');
  }
  return values;
}

function readStdin() {
  if (process.stdin.isTTY) return '';
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function run(spec, values) {
  const { window, doc } = loadWebview();

  for (const [id, value] of Object.entries(values)) {
    const el = doc.getElementById(id);
    if (!el) die('this build has no field #' + id + ' - run `npm run build` in the extension repo');
    if (el.tagName === 'SELECT') el.value = value;
    else if (el.type === 'checkbox') el.checked = value !== 'false' && value !== '0';
    else el.value = value;
    el.dispatchEvent(new window.Event('input', { bubbles: true }));
    el.dispatchEvent(new window.Event('change', { bubbles: true }));
  }

  const button = doc.getElementById(spec.button);
  if (!button) die('this build has no button #' + spec.button);
  button.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));

  if (!spec.out) {
    die(spec.id + ' produces a file download, which only works in the editor or the browser.');
  }
  const out = doc.getElementById(spec.out);
  const svg = out && out.querySelector && out.querySelector('svg');
  if (svg) return svg.outerHTML;
  return (out.textContent || '').trim();
}

function main() {
  const argv = process.argv.slice(2);
  const first = argv[0];

  if (!first || first === 'help' || first === '--help' || first === '-h') {
    process.stdout.write(usage());
    return;
  }
  if (first === 'list' || first === '--list') {
    process.stdout.write(listTools().trimStart() + '\n');
    return;
  }
  if (first === '--version' || first === '-v') {
    process.stdout.write(VERSION + '\n');
    return;
  }

  const spec = specFor(first);
  if (!spec) {
    const near = SPECS.map((s) => s.id).filter((id) => id.includes(first) || first.includes(id));
    die(
      'no tool called "' + first + '".' +
        (near.length ? ' Did you mean: ' + near.join(', ') + '?' : '') +
        '\nRun `devops-toolbox list` to see all 36.'
    );
  }

  const rest = argv.slice(1);
  if (rest.includes('--help') || rest.includes('-h')) {
    process.stdout.write(toolHelp(spec) + '\n');
    return;
  }

  const values = parseArgs(spec, rest);
  const fields = Object.keys(spec.inputs || {});

  // Stdin fills the single-input tools, so the CLI composes with pipes. For a
  // multi-field tool it fills the first field only if that one was not given.
  if (fields.length && values[fields[0]] === undefined) {
    const piped = readStdin();
    if (piped.trim()) values[fields[0]] = piped.replace(/\n$/, '');
  }

  if (fields.length === 1 && values[fields[0]] === undefined) {
    die(spec.id + ' needs input. Try:\n\n' + toolHelp(spec));
  }

  const result = run(spec, values);
  if (!result) die(spec.id + ' produced no output for that input.');
  process.stdout.write(result + '\n');
}

main();
