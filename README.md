# EcoLoop — Hackathon Demo

A self-contained, runnable demo of the EcoLoop PRD: **report waste → collector pickup → recycler verification → receipt → rewards → redemption → sponsor impact**.

The front end still runs with no build step. A real backend is included for the public deployment: a Netlify Function using Netlify Blobs for persistent state and server-side auth. Local `file://` and the plain static server fall back to browser storage so the demo works offline.

## Run it

**Option A — just open the file**

Double-click `index.html` (or open it in your browser). Everything works from `file://`, except PWA install/service-worker features.

**Option B — local server (enables PWA + service worker)**

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Then open <http://localhost:4173/>.

## Accounts

The app now opens on a **registration screen**. You must register before you can log in.

- A **pre-registered demo account** is seeded on first load, so you can log in immediately:
  - Email: `uduakabasidominic@gmail.com`
  - Password: `EcoLoop2026!`
  - On the login screen, click **Use demo login** to fill both fields.
- You can also **register** with name, email or phone, password (6+ characters) and a role. All roles are selectable in this demo so you can explore every workspace.
- **Log in** with the same email/phone and password. On the hosted demo, auth and sessions are handled by the backend; offline/local mode hashes locally. Change the seeded password in `src/auth.js` **and** `netlify/functions/api.js` before any real deployment.
- **Log out** with the ↪ button in the top bar or **Log out** in the sidebar.
- **Reset demo data** clears registered accounts and sends you back to the registration screen.
- The registration screen also includes a short explanation of what EcoLoop is about. A full **About EcoLoop** screen is available in the app sidebar.

## 3-minute demo script

1. **Register** an account (choose any role), or log in if you already registered.
2. Click **Demo guide** for the on-screen script. Switch personas with the **Viewing as** dropdown in the top bar.
3. **Chidi Okafor (Contributor)** → *Report waste* → submit a PET pickup request.
4. **Ngozi Adeyemi (Collector)** → *Available jobs* → **Accept job** → **Mark picked up** → copy the batch code from the QR modal.
5. **Lagos Recycling Hub (Recycler)** → *Verify batch* → enter the batch code → weigh → **Approve & mint receipt**.
6. A receipt opens with an evidence hash, simulated tx signature and proof link. Use **Verify a receipt** to look it up by code later.
7. **Chidi Okafor** → *Rewards* → *Redeem* → simulate ₦500 airtime.
8. **GreenWave Foods (Sponsor)** → *Impact dashboard* → export the CSV report.
9. **EcoLoop Ops (Admin)** → pause rewards, change rates, review flags, manage partners.

Seed data also includes ready batches: `ECO-4821` (Picked up) and `ECO-9912` (Delivered), plus verified receipts `ECO-2284` and `ECO-7710`.

## What is real vs simulated

| Part | Status in this demo |
| --- | --- |
| Registration, login, logout | Working locally; passwords hashed in-browser, no backend |
| End-to-end workflow, role views, state transitions | Working |
| Reward math (70% contributor / 30% collector), caps via pool balance | Working |
| SHA-256 evidence hash of batch data | Real when served over `http://localhost` or HTTPS; deterministic fallback on `file://` |
| Solana transaction / signature | **Simulated locally** — clearly labelled; Explorer links are for the demo signature format |
| Embedded wallets | Generated locally for the demo; no Privy/Web3Auth integration |
| Airtime / cash-out | Simulated |
| Photos / map | Locally stored compressed images; schematic Lagos map (no Mapbox token) |
| Persistence | `localStorage` — *Reset demo data* restores seed data and clears accounts/session |

The production architecture described in the PRD (Anchor program, Token-2022 non-transferable points or devnet USDC, Privy wallets, Helius RPC, Postgres, airtime API) is the swap-in path. `src/store.js` is the single place where receipt/reward issuance happens, so it is the natural seam for a real Solana transaction service.

## File structure

```
index.html            App shell and script order
serve.ps1             Optional zero-dependency static server
manifest.webmanifest  PWA manifest
sw.js                 Offline cache
icon.svg              App icon
src/
  data.js             Materials, seed data, hashing, formatting helpers
  store.js            State, actions, reward logic, persistence
  auth.js             Registration, login, logout, session persistence
  views.js            Auth gate, About screen, role views and shared components
  app.js              Hash routing, delegated events, clipboard, CSV export
  styles.css          All styles
```

## Honest framing for judges

Solana does **not** prove that a bottle was recycled. The recycler's verified weigh-in is the trust anchor. The chain makes the *result* of that verification permanent, cheap and publicly checkable — which is what sponsors actually need. This demo says that plainly in the UI.
