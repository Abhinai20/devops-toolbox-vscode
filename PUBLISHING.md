# Publishing

> **Current channel: GitHub Releases, not Open VSX.** As of 2026-12-09 the
> Eclipse Publisher Agreement would not go through, and it is an
> account-identity step no script can complete. Releases is where 0.1.1 and
> later ship from. The Open VSX material below is kept because the reasoning
> about *which registry* is still correct — only the account step is blocked.
>
> **To cut a release:** `npm run package && npm run release`. It takes the
> notes from this version's `CHANGELOG.md` section and refuses to overwrite a
> tag that already exists, so bump `version` in `package.json` first.
>
> **What this channel costs:** discovery. Nobody browses Releases. It makes the
> extension installable and linkable, not findable. If that turns out to be the
> binding constraint, the next option is an npm/`npx` CLI — npm needs only an
> email signup, no agreement.

`npm run preflight` checks everything that can be checked without an account.
It only treats an unclaimed Open VSX namespace as a blocker when run as
`node build/preflight.js --openvsx` (which is what `npm run publish` does); for
a GitHub Release it is a warning.

## One registry, if the agreement ever clears: Open VSX

**The VS Code Marketplace is deliberately not a target.** It is the only
registry Microsoft runs, and it authenticates publishers with nothing but an
Azure DevOps Personal Access Token — there is no GitHub login and no plain
Microsoft-account path. That account requirement buys nothing here:

| Registry | Who installs from it | Auth |
|---|---|---|
| **Open VSX** | **Antigravity IDE**, Cursor, VSCodium, Windsurf, Gitpod, Theia | GitHub |
| VS Code Marketplace | Microsoft's VS Code only | Azure DevOps PAT |

You use **Antigravity IDE**. This is not a guess — its own
`resources/app/product.json` (version 1.107.0) reads:

```json
"extensionsGallery": {
  "serviceUrl": "https://open-vsx.org/vscode/gallery",
  "itemUrl": "https://open-vsx.org/vscode/item"
}
```

Open VSX **is** Antigravity's marketplace. Microsoft's terms also bar VS Code
forks from using the Marketplace at all, so the registry that needs an Azure
account is one your editor could not read even if you had the account. Open
VSX additionally has far less search competition — for a project whose whole
point is borrowing distribution, it is the one that matters.

If you ever want the Marketplace too, it is additive: create the Azure DevOps
org then, and run `npx @vscode/vsce publish` alongside. Nothing here blocks it.

## 1. Get an Open VSX token

1. Sign in at <https://open-vsx.org> with **GitHub**.
2. You will be asked to sign the **Eclipse Foundation Publisher Agreement**.
   To be clear about what this is not: the Eclipse Foundation is the
   non-profit that *operates Open VSX*. This is a one-page web form and a
   free account — it does not involve the Eclipse IDE, and it changes
   nothing about using Antigravity. One form, no payment, no Microsoft or
   Azure anything.
3. Settings → Access Tokens → generate one. Treat it like a password; **don't
   paste it into a chat window**. Put it in your environment instead:

```powershell
$env:OVSX_PAT = "<token>"   # PowerShell, current session only
```

## 2. Claim the namespace

The namespace must match the `publisher` field in `package.json` (`abhinai20`).

```sh
npx --yes ovsx create-namespace abhinai20 -p $env:OVSX_PAT
```

Preflight checks this and fails until it exists.

## 3. Publish

```sh
npm run publish          # build + test + preflight, then ovsx publish
```

To install a local build into Antigravity without publishing:

```powershell
& "$env:LOCALAPPDATA\Programs\Antigravity IDE\bin\antigravity-ide.cmd" `
    --install-extension devops-toolbox-0.1.0.vsix --force
```

If `ovsx` does not pick the token up from the environment, pass it
explicitly: `npx --yes ovsx publish -p $env:OVSX_PAT`.

## Versions are permanent

A published version number can never be reused. Publishing `0.1.0` with a
broken link means the fix ships as `0.1.1` and the bad version stays in the
history. That is why `npm run publish` runs the build, the tests and the
preflight first, and why it refuses to proceed while any blocker stands.

## Updating later

```sh
npm version patch     # or minor / major
npm run publish
```

Re-run `npm run build` after any change to the website — the tools live
there, not here.
