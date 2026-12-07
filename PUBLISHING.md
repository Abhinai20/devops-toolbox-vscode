# Publishing

`npm run preflight` checks everything that can be checked without an account.

## One registry: Open VSX

**The VS Code Marketplace is deliberately not a target.** It is the only
registry Microsoft runs, and it authenticates publishers with nothing but an
Azure DevOps Personal Access Token — there is no GitHub login and no plain
Microsoft-account path. That account requirement buys nothing here:

| Registry | Who installs from it | Auth |
|---|---|---|
| **Open VSX** | **Cursor**, VSCodium, Windsurf, Gitpod, Theia | GitHub |
| VS Code Marketplace | Microsoft's VS Code only | Azure DevOps PAT |

You use **Cursor**, which cannot install from the Marketplace at all. So the
registry that needs an Azure account is the one registry your own editor
cannot read. Open VSX also has far less search competition — for a project
whose whole point is borrowing distribution, it is the one that matters.

If you ever want the Marketplace too, it is additive: create the Azure DevOps
org then, and run `npx @vscode/vsce publish` alongside. Nothing here blocks it.

## 1. Get an Open VSX token

1. Sign in at <https://open-vsx.org> with **GitHub**.
2. You will be asked to sign the **Eclipse Foundation Publisher Agreement**.
   This needs a free Eclipse account with the same email as your GitHub
   account — one form, no payment, no Microsoft or Azure anything.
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
