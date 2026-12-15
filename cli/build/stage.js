#!/usr/bin/env node
// Copies the files the CLI needs at runtime into cli/runtime/, because npm
// cannot pack anything above the package root and the toolbox itself lives one
// directory up.
//
// Nothing here is edited by hand and nothing is committed: runtime/ is a build
// output, staged on `npm run stage` and again by `prepack` so a publish can
// never ship a stale copy. The source of truth stays ../media, which is itself
// generated from the website by `npm run build`.
//
// mermaid.min.js is deliberately left behind - 3.5MB of browser rendering
// engine for a tool that can only draw a diagram on a screen. dom.js already
// stubs it, and the CLI says so if you ask for it.

const fs = require('fs');
const path = require('path');

const CLI = path.resolve(__dirname, '..');
const REPO = path.resolve(CLI, '..');
const OUT = path.join(CLI, 'runtime');

const COPY = [
  'build/dom.js',
  'build/tool-specs.js',
  'media/toolbox.html',
  'media/app.js',
  'media/shim.js',
  'media/style.css',
  'media/tools.json',
  'media/vendor/html-docx.js',
  'media/vendor/js-yaml.min.js',
  'media/vendor/marked.umd.min.js',
];

function main() {
  fs.rmSync(OUT, { recursive: true, force: true });

  let bytes = 0;
  for (const rel of COPY) {
    const from = path.join(REPO, rel);
    if (!fs.existsSync(from)) {
      console.error(`stage: missing ${rel} - run \`npm run build\` in the repo root first`);
      process.exit(1);
    }
    const to = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    bytes += fs.statSync(to).size;
  }

  console.log(`staged ${COPY.length} files, ${(bytes / 1024).toFixed(0)} KB -> cli/runtime/`);
}

main();
