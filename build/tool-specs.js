// The one table that says how to drive each tool: which fields it reads, which
// button runs it, and where its answer lands. Two consumers share it so they
// can never drift apart - `build/tools-test.js` asserts the tools are correct,
// and `bin/devops-toolbox.js` runs them from the command line. A tool added to
// the webview is added here once.
//
// `inputs` doubles as the CLI's worked example for each tool, so every value
// here should be a realistic thing to type, not filler.

// id -> { inputs, button, out, expect? }
// `expect` is a function over the output text; omit it where correctness is a
// matter of wording rather than a checkable value.
const SPECS = [
  { id: 'yaml', out: 'yaml-result', button: 'yaml-check-btn',
    inputs: { 'yaml-input': 'a: 1\nb:\n  - x\n  - y\n' },
    expect: (t) => /valid/i.test(t) && !/error|invalid/i.test(t) },

  { id: 'jsonyaml', out: 'jy-result', button: 'jy-to-yaml-btn',
    inputs: { 'jy-input': '{"name":"web","port":8080}' },
    expect: (t) => /name:\s*web/.test(t) && /port:\s*8080/.test(t) },

  { id: 'xmljson', out: 'xmljson-result', button: 'xmljson-to-json-btn',
    inputs: { 'xmljson-input': '<root><name>web</name></root>' },
    expect: (t) => /"name"/.test(t) && /web/.test(t) },

  { id: 'jsonschema', out: 'jsonschema-result', button: 'jsonschema-generate-btn',
    inputs: { 'jsonschema-input': '{"id":1,"tags":["a"]}' },
    expect: (t) => /"type"/.test(t) && /object/.test(t) && /(integer|number)/.test(t) },

  { id: 'structdiff', out: 'structdiff-result', button: 'structdiff-run-btn',
    inputs: { 'structdiff-left': '{"a":1,"b":2}', 'structdiff-right': '{"a":1,"b":3}' },
    expect: (t) => /\bb\b/.test(t) && /3/.test(t) },

  { id: 'k8slint', out: 'k8s-result', button: 'k8s-lint-btn',
    inputs: { 'k8s-input': 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  template:\n    spec:\n      containers:\n        - name: web\n          image: nginx:latest\n' },
    expect: (t) => /latest/i.test(t) },

  { id: 'dockerlint', out: 'docker-result', button: 'docker-lint-btn',
    inputs: { 'docker-input': 'FROM node:latest\nRUN apt-get install -y curl\n' },
    expect: (t) => /latest/i.test(t) },

  { id: 'k8squantity', out: 'k8sq-result', button: 'k8sq-convert-btn',
    inputs: { 'k8sq-input': '1Gi' },
    // 1Gi is exactly 1073741824 bytes; accept a grouped or plain rendering.
    expect: (t) => /1[,.]?073[,.]?741[,.]?824/.test(t) || /1\.07\s*GB/i.test(t) },

  { id: 'resourcequota', out: 'resourcequota-result', button: 'resourcequota-calc-btn',
    inputs: { 'resourcequota-input': '500m\n250m\n250m' },
    // 500m + 250m + 250m = 1000m = 1 CPU
    expect: (t) => /\b1\b/.test(t) },

  { id: 'jsonpath', out: 'jsonpath-result', button: 'jsonpath-run-btn',
    inputs: { 'jsonpath-input': '{"items":[{"name":"a"},{"name":"b"}]}', 'jsonpath-expr': '{.items[*].name}' },
    expect: (t) => /a/.test(t) && /b/.test(t) },

  { id: 'k8sgen', out: 'k8sgen-result', button: 'k8sgen-generate-btn',
    inputs: { 'k8sgen-name': 'web', 'k8sgen-image': 'nginx:1.27', 'k8sgen-port': '8080', 'k8sgen-replicas': '2' },
    expect: (t) => /kind:\s*Deployment/.test(t) && /kind:\s*Service/.test(t) && /nginx:1\.27/.test(t) },

  { id: 'slo', out: 'slo-result', button: 'slo-calc-btn',
    inputs: { 'slo-target': '99.9', 'slo-observed': '' },
    // 0.1% of 30 days is 43.2 minutes - the number everyone quotes.
    expect: (t) => /43/.test(t) },

  { id: 'tf', out: 'tf-result', button: 'tf-format-btn',
    inputs: { 'tf-input': '  # module.a.aws_instance.b will be created\n  + resource "aws_instance" "b" {\n' },
    expect: (t) => /aws_instance/.test(t) },

  { id: 'iampolicy', out: 'iampolicy-result', button: 'iampolicy-check-btn',
    inputs: { 'iampolicy-input': '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":"*","Resource":"*"}]}' },
    expect: (t) => /wildcard|\*/.test(t) },

  { id: 'semver', out: 'semver-result', button: 'semver-check-btn',
    inputs: { 'semver-constraint': '^1.2.0', 'semver-versions': '1.2.3\n1.3.0\n2.0.0' },
    // ^1.2.0 admits 1.2.3 and 1.3.0 but never 2.0.0.
    expect: (t) => /1\.2\.3/.test(t) && /1\.3\.0/.test(t) && /2\.0\.0/.test(t) },

  { id: 'jwt', out: 'jwt-result', button: 'jwt-decode-btn',
    inputs: { 'jwt-input': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIn0.sig' },
    // The canonical jwt.io sample: HS256 header, sub 1234567890.
    expect: (t) => /HS256/.test(t) && /1234567890/.test(t) },

  { id: 'chmod', out: 'chmod-result', button: 'chmod-to-symbolic-btn',
    inputs: { 'chmod-octal': '755' },
    expect: (t) => /rwxr-xr-x/.test(t) },

  { id: 'secretscanner', out: 'secretscanner-result', button: 'secretscanner-scan-btn',
    inputs: { 'secretscanner-input': 'aws_access_key_id = AKIAIOSFODNN7EXAMPLE\n' },
    expect: (t) => /AKIA|aws/i.test(t) },

  { id: 'regex', out: 'regex-result', button: 'regex-test-btn',
    inputs: { 'regex-pattern': '\\d+', 'regex-flags': 'g', 'regex-text': 'abc 123 def 45' },
    expect: (t) => /123/.test(t) && /45/.test(t) },

  { id: 'curl', out: 'curl-result', button: 'curl-convert-btn',
    inputs: { 'curl-input': "curl -X POST https://api.example.com/v1/things -H 'Content-Type: application/json' -d '{\"a\":1}'" },
    expect: (t) => /fetch|requests|Invoke-RestMethod/i.test(t) && /POST/.test(t) },

  { id: 'restmock', out: 'restmock-result', button: 'restmock-generate-btn',
    inputs: { 'restmock-path': '/things', 'restmock-json': '{"id":1}' },
    expect: (t) => /express/i.test(t) && /\/things/.test(t) },

  { id: 'envparser', out: 'envparser-result', button: 'envparser-check-btn',
    inputs: { 'envparser-input': 'FOO=1\nFOO=2\nBAR=\n' },
    expect: (t) => /FOO/.test(t) },

  { id: 'nginxfmt', out: 'nginxfmt-result', button: 'nginxfmt-format-btn',
    inputs: { 'nginxfmt-input': 'server { listen 80; location / { proxy_pass http://app; } }' },
    expect: (t) => /\n/.test(t) && /listen 80;/.test(t) },

  { id: 'cron', out: 'cron-result', button: 'cron-explain-btn',
    inputs: { 'cron-input': '0 9 * * 1-5' },
    expect: (t) => /9/.test(t) && /(mon|weekday)/i.test(t) },

  { id: 'cronbuilder', out: 'cronbuilder-result', button: 'cronbuilder-build-btn',
    inputs: { 'cronbuilder-minute': '30', 'cronbuilder-hour': '2', 'cronbuilder-dom': '*', 'cronbuilder-month': '*', 'cronbuilder-dow': '*' },
    expect: (t) => /30 2 \* \* \*/.test(t) },

  { id: 'cronnext', out: 'cronnext-result', button: 'cronnext-calc-btn',
    inputs: { 'cronnext-input': '0 9 * * *' },
    expect: (t) => /\d{4}-\d{2}-\d{2}|\d{2}:\d{2}/.test(t) },

  { id: 'timestamp', out: 'ts-result', button: 'ts-to-date-btn',
    inputs: { 'ts-unix': '0' },
    // Unix epoch zero is 1970-01-01.
    expect: (t) => /1970/.test(t) },

  { id: 'timezone', out: 'tz-result', button: 'tz-convert-btn',
    inputs: { 'tz-datetime': '2026-01-01T12:00' },
    expect: (t) => /\d{2}:\d{2}/.test(t) },

  { id: 'cidr', out: 'cidr-result', button: 'cidr-calc-btn',
    inputs: { 'cidr-input': '10.0.0.0/24' },
    // /24 is mask 255.255.255.0, broadcast .255, 254 usable hosts.
    expect: (t) => /255\.255\.255\.0/.test(t) && /10\.0\.0\.255/.test(t) && /254/.test(t) },

  { id: 'cidroverlap', out: 'cidroverlap-result', button: 'cidroverlap-check-btn',
    inputs: { 'cidroverlap-input': '10.0.0.0/24\n10.0.0.128/25' },
    // The second is wholly inside the first; this must report an overlap.
    expect: (t) => /overlap/i.test(t) && !/no overlap/i.test(t) },

  { id: 'subnetplanner', out: 'subnetplanner-result', button: 'subnetplanner-plan-btn',
    inputs: { 'subnetplanner-cidr': '10.0.0.0/16', 'subnetplanner-prefix': '24' },
    // A /16 split into /24s starts at 10.0.0.0 and 10.0.1.0.
    expect: (t) => /10\.0\.0\.0\/24/.test(t) && /10\.0\.1\.0\/24/.test(t) },

  { id: 'findbuilder', out: 'findbuilder-result', button: 'findbuilder-build-btn',
    inputs: { 'findbuilder-path': '/var/log', 'findbuilder-name': '*.log' },
    expect: (t) => /^find/.test(t) && /\/var\/log/.test(t) && /\*\.log/.test(t) },

  { id: 'sedbuilder', out: 'sedbuilder-result', button: 'sedbuilder-build-btn',
    inputs: { 'sedbuilder-pattern': 'foo', 'sedbuilder-replacement': 'bar', 'sedbuilder-file': 'app.conf' },
    expect: (t) => /^sed/.test(t) && /s\/foo\/bar\//.test(t) },

  { id: 'tlsdecoder', out: 'tlsdecoder-result', button: 'tlsdecoder-decode-btn',
    inputs: { 'tlsdecoder-input': 'not a certificate' },
    // No PEM fixture here, so assert the failure path is handled rather than
    // that a certificate parses.
    expect: (t) => t.length > 0 && !/^undefined/.test(t) },

  { id: 'mermaid', out: 'mermaid-result', button: 'mermaid-render-btn',
    inputs: { 'mermaid-input': 'graph TD; A-->B;' },
    runs: (el) => !!el && !!el.querySelector('svg'),
    skipCorrect: 'mermaid is stubbed in jsdom; real rendering is verified in the browser' },

  { id: 'md2word', out: null, button: 'md-convert-btn',
    inputs: { 'md-input': '# Title\n\n**bold**' },
    skipCorrect: 'produces a .docx download, which jsdom cannot capture' },
];

module.exports = { SPECS };
