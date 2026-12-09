#!/usr/bin/env node
// Cuts a GitHub Release and attaches the .vsix.
//
// GitHub Releases is the live distribution channel. Open VSX is blocked on the
// Eclipse Publisher Agreement, which is an account-identity step no script can
// do; `npm run publish` still targets it for whenever that clears.
//
// Unlike a registry, a Release tag can be deleted and recut — but a tag people
// may already have downloaded should not be, so this refuses to clobber one.

const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const pkg = require('../package.json');
const tag = `v${pkg.version}`;
const vsix = path.resolve(__dirname, '..', `${pkg.name}-${pkg.version}.vsix`);

function gh(args, opts = {}) {
  return execFileSync('gh', args, { encoding: 'utf8', ...opts }).trim();
}

if (!fs.existsSync(vsix)) {
  console.error(`No ${path.basename(vsix)} — run \`npm run package\` first.`);
  process.exit(1);
}

let exists = true;
try {
  gh(['release', 'view', tag, '--json', 'tagName'], { stdio: ['ignore', 'pipe', 'ignore'] });
} catch {
  exists = false;
}

if (exists) {
  console.error(`Release ${tag} already exists. Bump "version" in package.json rather than`);
  console.error('overwriting a tag someone may already have downloaded.');
  process.exit(1);
}

// The release notes come from this version's CHANGELOG section, so the two
// can't drift.
const changelog = fs.readFileSync(path.resolve(__dirname, '..', 'CHANGELOG.md'), 'utf8');
const section = changelog.split(/^## /m).find((s) => s.startsWith(pkg.version));
if (!section) {
  console.error(`CHANGELOG.md has no "## ${pkg.version}" section to use as release notes.`);
  process.exit(1);
}

const install = `
### Install

Download \`${path.basename(vsix)}\` below, then:

\`\`\`sh
# Antigravity IDE
antigravity-ide --install-extension ${path.basename(vsix)}

# Cursor / VSCodium / Windsurf
cursor --install-extension ${path.basename(vsix)}
\`\`\`

Or from the editor: **Extensions** → **…** menu → **Install from VSIX…**
`;

const notes = `${section.replace(/^\S+\s*/, '').trim()}\n${install}\nMIT licensed.`;
const notesFile = path.join(os.tmpdir(), `release-notes-${pkg.version}.md`);
fs.writeFileSync(notesFile, notes);

gh(['release', 'create', tag, vsix, '--title', `DevOps Toolbox ${pkg.version}`, '--notes-file', notesFile], {
  stdio: 'inherit',
});
try {
  fs.unlinkSync(notesFile);
} catch {
  // a leftover temp file is not worth failing a published release over
}

console.log(`\nReleased ${tag}.`);
