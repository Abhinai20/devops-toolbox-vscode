# devops-toolbox-cli

36 DevOps tools in one command. No install, no account, no network.

```bash
npx devops-toolbox-cli cidr 10.0.0.0/24
```

```
Network      10.0.0.0
Netmask      255.255.255.0
Broadcast    10.0.0.255
First host   10.0.0.1
Last host    10.0.0.254
Usable hosts 254
```

## Nothing you pipe in leaves your machine

There is no network call in this package. Not telemetry, not a version check,
not an API. You can read `bin/devops-toolbox.js` top to bottom in a few minutes
and confirm it — it is one file. The one tool in the toolbox that did call a
remote API is deliberately not shipped here.

That matters for the things you would actually paste into these tools: a JWT
from a production request, a kubeconfig, an IAM policy, a certificate, a `.env`
file you are checking for leaked secrets.

## Use it

```bash
npx devops-toolbox-cli list                 # all 36 tools
npx devops-toolbox-cli <tool> --help        # what one tool takes
```

Install it if you reach for it often:

```bash
npm install -g devops-toolbox-cli
devops-toolbox jwt <token>
dtbox cidr 10.0.0.0/24                      # dtbox is the short name
```

Anything with a single input reads an argument or stdin, so it composes:

```bash
cat deploy.yaml | devops-toolbox k8slint
kubectl get deploy web -o yaml | devops-toolbox k8slint
cat .env | devops-toolbox secretscanner
devops-toolbox jsonyaml < config.json
```

Tools with more than one input take named fields:

```bash
devops-toolbox regex --pattern '\d+' --flags g --text 'abc 123 def 45'
devops-toolbox subnetplanner --cidr 10.0.0.0/16 --prefix 24
devops-toolbox k8sgen --name web --image nginx:1.27 --port 8080 --replicas 2
```

## What is in it

Format & validate YAML, JSON, XML, Terraform plans, nginx configs, JSON Schema.
Lint Kubernetes manifests and Dockerfiles. Decode JWTs and TLS certificates.
Scan for leaked secrets. Explain and build cron expressions. Calculate CIDR
ranges, subnet plans, overlaps, Kubernetes resource quantities and SLO error
budgets. Convert curl commands to code, timestamps to dates, JSON to YAML.
Build `find` and `sed` invocations. `devops-toolbox list` prints the lot.

Two tools only work where there is a screen: `md2word` produces a Word
download, and `mermaid` renders a diagram (the CLI prints its SVG).

## Same code as the website and the editor extension

The tools are not reimplemented here. This package loads the same built
document that [the website](https://abhinai20.github.io/devops-toolbox/) and the
[editor extension](https://github.com/Abhinai20/devops-toolbox-vscode) run,
fills the fields and reads the answer back out. A tool cannot behave one way in
your browser and another in your terminal, because there is only one of it.

## Requirements

Node 18 or newer. MIT licensed.
