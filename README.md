# EcoLoop — Hackathon Demo

A mobile-first demo of the EcoLoop PRD: **report waste → collector pickup → recycler verification → receipt → rewards → redemption → sponsor impact**.

The public deployment runs on **Netlify**: static frontend, a Netlify Function backend, and Netlify Blobs for shared persistence. Local `file://` and the plain static server fall back to browser storage so the demo also works offline.

## Run it

### Public demo

Live URL: <https://ecoloop-demo.netlify.app>
GitHub repo: <https://github.com/Uduaksam-crypto/ecoloop-demo>

### Local, with backend

Requires Node.js 20+.

```powershell
npm install
npm run dev
```

Then open the URL printed by Netlify CLI (usually <http://localhost:8888/>). `npm run dev` regenerates the server runtime bundle before starting the local backend.

### Local, static only

No dependencies required.

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Then open <http://localhost:4173/>. This mode uses browser storage only.

You can also double-click `index.html`. `file://` works for the main flow, except PWA install/service-worker features.

## Accounts

The app opens on a **registration screen**. You must register before you can log in.

- **Pre-registered demo account** (also seeded in the backend):
  - Email: `uduakabasidominic@gmail.com`
  - Password: `EcoLoop2026!`
  - On the login screen, click **Use demo login** to fill both fields.
  - This is the demo controller account: it can switch between all seeded personas.
- You can register with name, email or phone, password (6+ characters), and a role. All roles are selectable in this demo so judges can explore every workspace.
- On the hosted demo, passwords are salted and hashed server-side with Node `scrypt`; sessions are random bearer tokens stored in Netlify Blobs. Offline/local mode uses a non-cryptographic browser hash and is clearly only a demo fallback.
- **Log out** with the ↪ button in the top bar or **Log out** in the sidebar.
- **Reset demo data** restores the seed state. On the backend this is restricted to the demo controller account or an admin account.
- The registration screen includes a short explanation of EcoLoop. A full **About EcoLoop** screen is available in the sidebar.

## 3-minute demo script

1. Log in with the demo account, or register your own.
2. Click **Demo guide** for the on-screen script. Switch personas with the **Viewing as** dropdown in the top bar.
3. **Chidi Okafor (Contributor)** → *Report waste* → submit a PET pickup request.
4. **Ngozi Adeyemi (Collector)** → *Available jobs* → **Accept job** → **Mark picked up** → copy the batch code from the QR modal.
5. **Lagos Recycling Hub (Recycler)** → *Verify batch* → enter the batch code → weigh → **Approve & mint receipt**.
6. A receipt opens with an evidence hash, simulated tx signature and proof link. Use **Verify a receipt** to look it up by code later.
7. **Chidi Okafor** → *Rewards* → *Redeem* → simulate ₦500 airtime.
8. **GreenWave Foods (Sponsor)** → *Impact dashboard* → export the CSV report.
9. **EcoLoop Ops (Admin)** → pause rewards, change rates, review flags, manage partners.

Seed data includes ready batches `ECO-4821` (Picked up) and `ECO-9912` (Delivered), plus verified receipts `ECO-2284`, `ECO-7710` and `ECO-3320`.

## Backend

The backend is server-authoritative: the browser sends an action (for example `addRequest` or `verifyBatch`), the Netlify Function replays that action against the shared database, applies role checks, and returns the canonical state. The browser cannot overwrite shared state directly.

| Endpoint | Purpose |
| --- | --- |
| `GET /.netlify/functions/api/health` | Health check used by the client to detect backend mode |
| `POST /.netlify/functions/api/register` | Create account + session |
| `POST /.netlify/functions/api/login` | Verify password + create session |
| `GET /.netlify/functions/api/state` | Restore authenticated session |
| `POST /.netlify/functions/api/logout` | Revoke session |
| `POST /.netlify/functions/api/action` | Replay an allowed store action |
| `POST /.netlify/functions/api/reset` | Restore seed state (demo controller/admin only) |

Persistence uses a single Netlify Blobs store (`ecoloop-data`) and key (`database-v1`). `scripts/build-runtime.js` embeds `src/data.js` and `src/store.js` into `netlify/lib/ecoloop-runtime.generated.js` so the server and browser apply identical workflow rules without runtime filesystem access.

### Deploy

```powershell
npm install
npm run build:runtime
npx netlify deploy --prod
```

The site is configured in `netlify.toml` with `publish = "."`, functions in `netlify/functions`, and no frontend build command. Set the Netlify site once with `npx netlify init`, then use the deploy command above.

## What is real vs simulated

| Part | Status in this demo |
| --- | --- |
| Registration, login, logout | Real on the hosted demo: server-side password hashing, sessions and shared state |
| Role checks / action permissions | Real on the hosted demo, enforced in the backend |
| Shared state across users/devices | Real via Netlify Blobs on the hosted demo |
| Local/offline fallback | Browser storage only; clearly not shared |
| End-to-end workflow, role views, state transitions | Working |
| Reward math (70% contributor / 30% collector), caps via pool balance | Working |
| SHA-256 evidence hash of batch data | Real Web Crypto hash on HTTPS/localhost; deterministic fallback on `file://` |
| Solana transaction / signature | **Simulated** — clearly labelled; Explorer links are for the demo signature format |
| Embedded wallets | Generated locally for the demo; no Privy/Web3Auth integration |
| Airtime / cash-out | Simulated |
| Photos / map | Locally stored compressed images; schematic Lagos map (no Mapbox token) |

The production architecture described in the PRD (Anchor program, Token-2022 non-transferable points or devnet USDC, Privy wallets, Helius RPC, Postgres, airtime API) is the swap-in path. `src/store.js` is the single place where receipt/reward issuance happens, so it is the natural seam for a real Solana transaction service.

## File structure

```
index.html            App shell and script order
serve.ps1             Optional zero-dependency static server
manifest.webmanifest  PWA manifest
sw.js                 Offline cache
icon.svg              App icon
package.json          Netlify CLI + Blobs dependency and scripts
netlify.toml          Netlify build/function/header config
scripts/
  build-runtime.js    Generates the bundled browser rules for the backend
netlify/
  functions/
    api.js            Backend API, auth, sessions, role checks, persistence
  lib/
    ecoloop-runtime.generated.js  Generated from src/data.js + src/store.js
src/
  data.js             Materials, seed data, hashing, formatting helpers
  store.js            State, actions, reward logic, optional backend sync
  api.js              Frontend backend bridge
  auth.js             Registration, login, logout, remote/local session
  views.js            Auth gate, About screen, role views and shared components
  app.js              Hash routing, delegated events, clipboard, CSV export
  styles.css          All styles
```

## Honest framing for judges

Solana does **not** prove that a bottle was recycled. The recycler's verified weigh-in is the trust anchor. The chain makes the *result* of that verification permanent, cheap and publicly checkable — which is what sponsors actually need. This demo says that plainly in the UI.
