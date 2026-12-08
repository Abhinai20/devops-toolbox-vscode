// Shared jsdom bootstrap for the test harnesses.
//
// Loads the built webview document with every local script inlined, so neither
// harness needs a web server, and returns the window plus anything the page
// logged to the console while starting up.

const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const MEDIA = path.resolve(__dirname, '..', 'media');

// Mermaid is a 3.5MB browser bundle that needs a layout engine jsdom does not
// have. The build already proves the file is wired in; stub it so the rest of
// app.js can be exercised.
const SKIP_VENDOR = new Set(['mermaid.min.js']);

function loadWebview() {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => errors.push(e.message));
  virtualConsole.on('error', (...args) => errors.push(args.join(' ')));

  let html = fs.readFileSync(path.join(MEDIA, 'toolbox.html'), 'utf8');
  html = html.split('%%ROOT%%').join('.').replace('%%CSP%%', "default-src 'none'");

  html = html.replace(/<script src="\.\/([^"]+)"><\/script>/g, (full, rel) => {
    const file = path.basename(rel);
    if (SKIP_VENDOR.has(file)) {
      return '<script>window.mermaid = { initialize() {}, render: async () => ({ svg: "<svg/>" }) };</script>';
    }
    const code = fs.readFileSync(path.join(MEDIA, rel), 'utf8');
    return `<script>\n${code}\n</script>`;
  });

  // The shim calls this; the real one is injected by VS Code.
  html = html.replace(
    '<body>',
    '<body>\n<script>window.acquireVsCodeApi = () => ({ postMessage() {}, getState: () => null, setState() {} });</script>'
  );

  const dom = new JSDOM(html, { runScripts: 'dangerously', virtualConsole, url: 'https://localhost/' });
  return { dom, window: dom.window, doc: dom.window.document, errors, MEDIA };
}

module.exports = { loadWebview, MEDIA, SKIP_VENDOR };
