# Changelog

## Unreleased

- **`devops-toolbox-cli` on npm.** The same 36 tools as a command line program,
  reading an argument or stdin so they compose with pipes. GitHub Releases makes
  the extension installable but not findable; npm is a shelf that does not
  require anyone to be told about it first.
- The table that says how to drive each tool moved to `build/tool-specs.js`, so
  the correctness harness and the CLI share one definition and cannot drift.
  `npm run test:cli` covers the CLI's own surface - parsing, stdin, exit codes.

## 0.1.1

- Removed the `sponsor` link. GitHub Sponsors is not enabled on this account, so the editor's Sponsor button led to a 404.
- README now says how to install the extension, and points at the web version for anyone who'd rather not install anything.
- `npm run release` cuts the GitHub Release and attaches the `.vsix`, with the notes taken from this file.

## 0.1.0

First release. 36 tools, all running locally in a webview with `connect-src 'none'`.

- **DevOps Toolbox: Open Tool…** — searchable list of every tool.
- **DevOps Toolbox: Open Toolbox** — the full toolbox with its sidebar.
- Follows the editor's light/dark theme on first open; the in-panel toggle still wins.
- Markdown → Word saves through VS Code's own save dialog, since webviews can't download.
- The AI Rephraser from the web version is deliberately left out: it calls a remote API, which this package promises not to do.
