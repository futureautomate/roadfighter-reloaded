# Setup

## Prerequisites

The game is pure JavaScript (Phaser 3 + Vite). **No Python, Ruby, C/C++ compilers, or
native dependencies are required.** Just Node and Git.

| Tool | Required version | Verify with |
|---|---|---|
| **Node.js** | ≥ 18 *(developed on 22.12)* | `node --version` |
| **npm** | ≥ 9 *(ships with Node)* | `npm --version` |
| **Git** | any recent version | `git --version` |
| **Browser** | Chrome / Edge / Firefox / Safari (last ~3 years) | — |

Get Node from https://nodejs.org/ (LTS installer), Git from https://git-scm.com/. Both
work identically on Windows, macOS, and Linux.

**WebGL** is preferred for rendering; the game falls back to 2D Canvas automatically if
the browser/GPU doesn't support it.

## First-time install

```bash
git clone git@github-work:futureautomate/roadfighter-reloaded.git
cd roadfighter-reloaded
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173/`) in your browser.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev`     | Start the Vite dev server with hot-reload at `http://localhost:5173/`. |
| `npm run build`   | Produce a production build in `dist/` — a static site you can host anywhere. |
| `npm run preview` | Serve the built `dist/` locally to verify the production build before deploying. |

## TLS cert workaround

On some Windows machines (especially with corporate antivirus or HTTPS-scanning firewalls),
`npm install` fails with:

```
npm ERR! code UNABLE_TO_VERIFY_LEAF_SIGNATURE
npm ERR! request to https://registry.npmjs.org/... failed,
         reason: unable to verify the first certificate
```

This is the AV/firewall intercepting HTTPS with its own root certificate that Node doesn't
trust (Node ships its own CA list and doesn't read the Windows certificate store by default).

**Fix (secure — adds trust, doesn't disable verification):** export your Windows trusted
certs to a PEM bundle and tell Node about them via `NODE_EXTRA_CA_CERTS`.

```powershell
# Generate the bundle (one-time, ~5 seconds)
$out = "$PSScriptRoot\..\win-ca-bundle.pem"
$stores = @('Cert:\LocalMachine\Root','Cert:\LocalMachine\CA','Cert:\CurrentUser\Root','Cert:\CurrentUser\CA')
$seen = @{}
$lines = New-Object System.Collections.Generic.List[string]
foreach ($s in $stores) {
  try {
    Get-ChildItem $s -ErrorAction Stop | ForEach-Object {
      if (-not $seen.ContainsKey($_.Thumbprint)) {
        $seen[$_.Thumbprint] = $true
        $b64 = [Convert]::ToBase64String($_.RawData, 'InsertLineBreaks')
        $lines.Add("-----BEGIN CERTIFICATE-----")
        $lines.Add($b64)
        $lines.Add("-----END CERTIFICATE-----")
      }
    }
  } catch {}
}
$lines -join "`n" | Out-File -FilePath $out -Encoding ascii

# Use it for npm install (this session only)
$env:NODE_EXTRA_CA_CERTS = (Resolve-Path $out).Path
npm install
```

To make this permanent across all PowerShell sessions, set the env var at the user level:

```powershell
[Environment]::SetEnvironmentVariable(
  "NODE_EXTRA_CA_CERTS",
  (Resolve-Path .\win-ca-bundle.pem).Path,
  "User"
)
```

After that, `npm install` works normally in any project. The PEM bundle is gitignored — it's
machine-specific and shouldn't be committed.

## Project layout

See the [main README](../README.md#-project-layout) for the file tree.

## Hot-reload + the dev workflow

`npm run dev` runs Vite with hot-module-reloading. Edit any file under `src/` and the
browser auto-reloads — usually under a second. The Preload scene regenerates all procedural
textures on reload, so you'll see visual tweaks immediately.

The game's tuning constants live in [`src/config/gameConfig.js`](../src/config/gameConfig.js)
— player stats, weapon tables, enemy behaviors, stage themes, boss scaling. Tweak there
without touching game logic.
