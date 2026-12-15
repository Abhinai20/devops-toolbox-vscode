# Publishing `devops-toolbox-cli` to npm

One manual step is unavoidable: npm needs an account, and only you can create
it. Everything after that is scripted.

## Why npm at all

GitHub Releases makes the extension installable, not findable — nobody browses
Releases. npm is the one remaining channel that needs no social post and no
agreement: an email signup, and the registry page is itself crawled. The
decision and its honest limits are recorded in
`blogspot-automation/GOAL.md` under **Channel decision — 2026-12-15**.

## 1. The account (you, once)

```sh
npm adduser          # or `npm login` if the account already exists
npm whoami           # should print your username
```

Email verification is required before a first publish, and npm will reject the
publish with `403 Forbidden - user must verify email` until it is done.

The package name `devops-toolbox` was already taken, which is why this is
`devops-toolbox-cli`. The name is claimed by the first publish, so nothing
needs reserving beforehand.

## 2. Check what will ship

```sh
cd cli
npm run stage              # copies the runtime files from ../media and ../build
npm pack --dry-run         # ~185 KB, 13 files
npm test                   # the CLI's own surface
```

`runtime/` is a build output and is gitignored. `prepack` stages it again on
every publish, so a stale copy cannot ship — but if `../media` is itself stale,
so is the package. Run `npm run build` in the repo root first whenever the
website changed.

## 3. Publish

```sh
cd cli
npm publish --access public
```

Then check it:

```sh
npx devops-toolbox-cli@latest cidr 10.0.0.0/24
```

## Versions are permanent

A published version number can never be reused, the same rule the extension
runs under. `npm unpublish` is allowed within 72 hours and is a last resort
rather than a fix — bump the patch version instead.

## What to measure, and when

Record downloads alongside the extension at the **2027-01-08** checkpoint:

```sh
npm view devops-toolbox-cli
curl -s https://api.npmjs.org/downloads/point/last-month/devops-toolbox-cli
```

npm's own download counts include mirrors and CI, so treat the number as a
ceiling rather than a count of people. If both this and the extension read
roughly zero, `GOAL.md` already says what that means — it is the
portfolio-asset answer arriving on schedule, not a reason to look for a fifth
channel.
