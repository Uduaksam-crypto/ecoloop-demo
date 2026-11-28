/* EcoLoop demo views. Pure render functions; all interactions are delegated in app.js. */
(function () {
  'use strict';

  const EL = window.EL;
  const s = EL.store;
  const esc = EL.esc;

  const NAV = {
    contributor: [
      { id: 'home', label: 'Overview', icon: '⌂' },
      { id: 'new-request', label: 'Report waste', icon: '＋' },
      { id: 'my-requests', label: 'My requests', icon: '≡' },
      { id: 'rewards', label: 'Rewards', icon: '✦' },
      { id: 'redeem', label: 'Redeem', icon: '◎' },
      { id: 'map', label: 'Map & hotspots', icon: '◈' }
    ],
    collector: [
      { id: 'jobs', label: 'Available jobs', icon: '⌕' },
      { id: 'my-pickups', label: 'My pickups', icon: '≡' },
      { id: 'collector-earnings', label: 'Earnings', icon: '✦' },
      { id: 'map', label: 'Map & hotspots', icon: '◈' }
    ],
    recycler: [
      { id: 'intake', label: 'Intake queue', icon: '≡' },
      { id: 'verify', label: 'Verify batch', icon: '✓' },
      { id: 'receipts', label: 'Receipt lookup', icon: '⌕' }
    ],
    sponsor: [
      { id: 'impact', label: 'Impact dashboard', icon: '◔' },
      { id: 'fund', label: 'Reward pool', icon: '◈' },
      { id: 'reports', label: 'Reports', icon: '↓' }
    ],
    admin: [
      { id: 'admin', label: 'Control centre', icon: '⚙' },
      { id: 'partners', label: 'Partners', icon: '♙' },
      { id: 'fraud', label: 'Fraud monitor', icon: '⚑' },
      { id: 'activity', label: 'Activity log', icon: '≡' }
    ]
  };

  const VIEW_TITLES = {
    home: 'Overview', 'new-request': 'Report waste', 'my-requests': 'My requests',
    rewards: 'Rewards', redeem: 'Redeem', map: 'Map & hotspots',
    jobs: 'Available jobs', 'my-pickups': 'My pickups', 'collector-earnings': 'Earnings',
    intake: 'Intake queue', verify: 'Verify batch', receipts: 'Receipt lookup',
    'receipt-detail': 'Receipt', impact: 'Impact dashboard', fund: 'Reward pool',
    reports: 'Reports', admin: 'Control centre', partners: 'Partners',
    fraud: 'Fraud monitor', activity: 'Activity log', about: 'About EcoLoop'
  };

  const DEFAULT_VIEW = {
    contributor: 'home', collector: 'jobs', recycler: 'intake', sponsor: 'impact', admin: 'admin'
  };

  /* ---------- Registration / login gate ---------- */

  function authForm(ctx) {
    const ui = ctx.ui;
    const mode = ui.auth.mode;
    const isRegister = mode === 'register';
    return '<div class="auth-tabs">' +
      '<button class="auth-tab' + (isRegister ? ' active' : '') + '" data-action="auth-mode" data-mode="register">Register</button>' +
      '<button class="auth-tab' + (!isRegister ? ' active' : '') + '" data-action="auth-mode" data-mode="login">Log in</button>' +
      '</div>' +
      '<h2>' + (isRegister ? 'Create your account' : 'Welcome back') + '</h2>' +
      '<p class="muted auth-intro">' + (isRegister
        ? 'Register first, then log in to explore the EcoLoop demo. A wallet is created for you automatically.'
        : 'Log in with the email or phone you registered with.') + '</p>' +
      (ui.auth.error ? '<div class="auth-error">⚠ ' + esc(ui.auth.error) + '</div>' : '') +
      '<form data-form="' + (isRegister ? 'register' : 'login') + '">' +
      (isRegister ? '<label class="field"><span>Full name</span><input name="name" placeholder="e.g. Ada Okafor" required></label>' : '') +
      '<label class="field"><span>Email or phone</span><input name="contact" type="text" value="' + (isRegister ? '' : esc(ui.auth.contact || '')) + '" placeholder="ada@example.com or +234…" required autocomplete="username"></label>' +
      (isRegister ? '<label class="field"><span>Account role</span><select name="role">' +
        Object.keys(EL.ROLES).map((r) => '<option value="' + r + '"' + (r === 'contributor' ? ' selected' : '') + '>' +
          EL.ROLES[r].icon + ' ' + esc(EL.ROLES[r].label) + '</option>').join('') +
        '</select><small class="muted">Demo: choose any role to explore that workspace.</small></label>' : '') +
      '<label class="field"><span>Password</span><input name="password" type="password" placeholder="' +
        (isRegister ? 'At least 6 characters' : 'Your password') + '" required minlength="' + (isRegister ? '6' : '1') + '" autocomplete="' +
        (isRegister ? 'new-password' : 'current-password') + '"></label>' +
      '<button class="btn btn-primary auth-submit" type="submit">' + (isRegister ? 'Register & continue' : 'Log in') + '</button>' +
      '</form>' +
      (!isRegister ? '<div class="demo-login"><div><span>Demo access</span><code>' + esc(EL.auth.demoLogin.email) + '</code></div>' +
        '<button class="btn btn-sm btn-outline" data-action="fill-demo-login">Use demo login</button></div>' : '') +
      '<div class="auth-switch">' + (isRegister ? 'Already registered?' : 'New to EcoLoop?') + ' ' +
      '<button data-action="auth-mode" data-mode="' + (isRegister ? 'login' : 'register') + '">' +
      (isRegister ? 'Log in' : 'Register here') + '</button></div>' +
      (!EL.auth.hasAccounts() ? '<div class="auth-hint">No accounts registered yet. Create one to enter the demo.</div>' : '');
  }

  function renderAuth(ctx) {
    return '<div class="auth-page"><section class="auth-story">' +
      '<div class="brand auth-brand"><div class="brand-mark">♻</div><div><strong>EcoLoop</strong><small>Waste2Value · Closing the loop</small></div></div>' +
      '<span class="eyebrow">Web3Fest Africa Hackathon · Solana devnet</span>' +
      '<h1>Turn household waste into <em>verified value.</em></h1>' +
      '<p class="auth-lead">EcoLoop is a recycling and circular economy platform. Residents report recyclables, community collectors pick them up, and partner recyclers verify the weight. Every verified batch becomes a tamper-proof receipt on Solana and earns rewards for the people who recovered it.</p>' +
      '<div class="story-steps">' +
      '<div><span>01</span><strong>Report</strong><small>Sort bottles, cans and paper and request a pickup.</small></div>' +
      '<div><span>02</span><strong>Verify</strong><small>A recycler weighs and confirms the material.</small></div>' +
      '<div><span>03</span><strong>Reward</strong><small>EcoPoints are issued and redeemable for airtime or data.</small></div>' +
      '<div><span>04</span><strong>Prove</strong><small>Sponsors see auditable impact, not self-reported claims.</small></div>' +
      '</div>' +
      '<div class="story-note"><span>◎</span><p><strong>Honest by design:</strong> Solana does not see the bottle. It makes the recycler’s verified result permanent, cheap and publicly checkable. Names, addresses and photos stay off-chain.</p></div>' +
      '<div class="story-footer">One neighbourhood · one recycler · a few collectors · real proof</div>' +
      '</section>' +
      '<section class="auth-side"><div class="auth-card">' + authForm(ctx) + '</div>' +
      '<p class="auth-disclaimer">Demo only. Hosted accounts and sessions are stored on the server; offline/local mode stores them in this browser. No real money, airtime or tokens are involved.</p>' +
      '</section></div>' + renderToasts(ctx);
  }

  function page(title, subtitle, body, actions) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1>' +
      (subtitle ? '<p>' + esc(subtitle) + '</p>' : '') + '</div>' +
      (actions ? '<div class="page-actions">' + actions + '</div>' : '') + '</div>' + body;
  }

  function statCard(label, value, sub, icon, tone) {
    return '<div class="stat-card ' + (tone || '') + '"><div class="stat-icon">' + icon + '</div>' +
      '<div class="stat-label">' + esc(label) + '</div><div class="stat-value">' + esc(value) + '</div>' +
      (sub ? '<div class="stat-sub">' + esc(sub) + '</div>' : '') + '</div>';
  }

  function statusPill(status) {
    return '<span class="pill ' + EL.statusClass(status) + '">' + esc(status) + '</span>';
  }

  function materialChip(material, showRate) {
    const m = EL.MATERIALS[material] || { label: material, icon: '♻️', color: '#777' };
    return '<span class="material-chip" style="--chip:' + m.color + '"><span>' + m.icon + '</span>' + esc(m.label) +
      (showRate ? ' <em>' + m.rate + ' pts/kg</em>' : '') + '</span>';
  }

  function userLine(id, roleLabel) {
    const u = s.user(id);
    if (!u) return '<span class="muted">Unknown</span>';
    return '<span class="user-line"><span class="mini-avatar">' + esc(u.name.charAt(0)) + '</span>' +
      '<span><strong>' + esc(u.name) + '</strong>' + (roleLabel ? '<small>' + esc(roleLabel) + '</small>' : '') + '</span></span>';
  }

  function empty(icon, title, text, action) {
    return '<div class="empty"><div class="empty-icon">' + icon + '</div><h3>' + esc(title) + '</h3>' +
      '<p>' + esc(text) + '</p>' + (action || '') + '</div>';
  }

  function steps(current) {
    const items = ['Reported', 'Accepted', 'Picked up', 'Verified'];
    const order = { Requested: 0, Accepted: 1, 'Picked up': 2, Delivered: 2, Verified: 3, Rejected: -1 };
    const idx = order[current] == null ? 0 : order[current];
    return '<div class="steps">' + items.map((it, i) =>
      '<div class="step ' + (i < idx ? 'done' : i === idx ? 'current' : '') + '"><span>' + (i < idx ? '✓' : i + 1) + '</span><small>' + it + '</small></div>'
    ).join('') + '</div>';
  }

  function requestCard(r, role) {
    const m = EL.MATERIALS[r.material] || { icon: '♻️', label: r.material };
    return '<article class="req-card">' +
      '<div class="req-top"><div class="req-icon" style="background:' + m.color + '18">' + m.icon + '</div>' +
      '<div class="req-main"><div class="req-title"><strong>' + esc(r.estKg) + ' kg · ' + esc(m.label) + '</strong>' + statusPill(r.status) + '</div>' +
      '<div class="req-meta">' + esc(r.area) + ' · ' + esc(r.address) + ' · ' + EL.timeAgo(r.createdAt) + '</div>' +
      (r.batchCode ? '<div class="batch-tag">Batch ' + esc(r.batchCode) + '</div>' : '') + '</div></div>' +
      steps(r.status) +
      (r.note ? '<p class="req-note">“' + esc(r.note) + '”</p>' : '') +
      '<div class="req-foot">' +
      (r.status === 'Verified' && s.receipt(r.batchCode)
        ? '<button class="btn btn-sm btn-ghost" data-action="view-receipt" data-id="' + esc(s.receipt(r.batchCode).id) + '">View receipt →</button>'
        : '') +
      (r.batchCode && r.status !== 'Verified'
        ? '<button class="btn btn-sm btn-ghost" data-action="show-qr" data-code="' + esc(r.batchCode) + '">Show batch QR</button>'
        : '') +
      (role === 'collector' && r.status === 'Requested'
        ? '<button class="btn btn-sm btn-primary" data-action="accept-request" data-id="' + esc(r.id) + '">Accept job</button>'
        : '') +
      (role === 'collector' && r.status === 'Accepted' && r.collectorId === s.currentUser().id
        ? '<button class="btn btn-sm btn-primary" data-action="mark-picked-up" data-id="' + esc(r.id) + '">Mark picked up</button>'
        : '') +
      '</div></article>';
  }

  function receiptCard(r, compact) {
    const m = EL.MATERIALS[r.material] || { label: r.material, icon: '♻️' };
    return '<article class="receipt-card ' + (compact ? 'compact' : '') + '">' +
      '<div class="receipt-head"><div><span class="receipt-kicker">Verified recycling receipt</span>' +
      '<h3>' + m.icon + ' ' + esc(m.label) + ' · ' + EL.kg(r.weightGrams / 1000) + '</h3></div>' +
      '<span class="chain-badge">◎ Solana devnet</span></div>' +
      '<div class="receipt-grid">' +
      '<div><small>Batch</small><strong>' + esc(r.batchCode) + '</strong></div>' +
      '<div><small>Verifier</small><strong>' + esc(s.userName(r.recyclerId)) + '</strong></div>' +
      '<div><small>Contributor</small><strong>' + esc(s.userName(r.contributorId)) + '</strong></div>' +
      '<div><small>Collector</small><strong>' + esc(s.userName(r.collectorId)) + '</strong></div>' +
      '<div><small>Recorded</small><strong>' + EL.dateTime(r.timestamp) + '</strong></div>' +
      '<div><small>Grade</small><strong>' + esc(r.grade) + '</strong></div>' +
      '</div>' +
      '<div class="receipt-points"><div><small>Contributor reward</small><strong>' + r.contributorPoints + ' pts</strong></div>' +
      '<div><small>Collector reward</small><strong>' + r.collectorPoints + ' pts</strong></div>' +
      '<div><small>Total issued</small><strong>' + r.totalPoints + ' pts</strong></div></div>' +
      '<div class="hash-row"><span>Evidence hash</span><code>' + esc(r.evidenceHash) + '</code></div>' +
      '<div class="hash-row"><span>Tx signature</span><code>' + esc(EL.short(r.signature, 14, 10)) + '</code></div>' +
      '<div class="receipt-foot">' +
      '<button class="btn btn-sm btn-ghost" data-action="copy-proof" data-id="' + esc(r.id) + '">Copy proof link</button>' +
      '<a class="btn btn-sm btn-outline" href="' + EL.explorerUrl(r.signature) + '" target="_blank" rel="noopener">View on Explorer ↗</a>' +
      '<button class="btn btn-sm btn-primary" data-action="view-receipt" data-id="' + esc(r.id) + '">Full receipt</button>' +
      '</div>' +
      (r.paused ? '<div class="inline-note">Rewards were paused when this receipt was recorded; no points were issued.</div>' : '') +
      '<div class="demo-note">Demo mode: signature is generated locally and is not a live devnet transaction.</div>' +
      '</article>';
  }

  function sectionTitle(title, subtitle, right) {
    return '<div class="section-head"><div><h2>' + esc(title) + '</h2>' +
      (subtitle ? '<p>' + esc(subtitle) + '</p>' : '') + '</div>' + (right || '') + '</div>';
  }

  function personSelect() {
    const groups = Object.keys(EL.ROLES).map((role) => {
      const users = s.getState().users.filter((u) => u.role === role);
      if (!users.length) return '';
      return '<optgroup label="' + esc(EL.ROLES[role].label) + 's">' + users.map((u) =>
        '<option value="' + esc(u.id) + '"' + (u.id === s.currentUser().id ? ' selected' : '') + '>' +
        esc(u.name) + ' · ' + EL.short(u.wallet, 5, 3) + '</option>').join('') + '</optgroup>';
    }).join('');
    return '<label class="persona-select"><span>Viewing as</span><select data-change="persona">' + groups + '</select></label>';
  }

  function renderShell(ctx) {
    const ui = ctx.ui;
    const u = s.currentUser();
    const nav = NAV[u.role] || [];
    const title = VIEW_TITLES[ui.view] || 'Overview';
    return '<div class="app-shell">' +
      '<aside class="sidebar" id="sidebar">' +
      '<button class="menu-close" data-action="close-nav" aria-label="Close menu" title="Close menu">×</button>' +
      '<div class="brand"><div class="brand-mark">♻</div><div><strong>EcoLoop</strong><small>Waste2Value · Closing the loop</small></div></div>' +
      '<div class="side-persona"><div class="side-avatar">' + esc(u.name.charAt(0)) + '</div>' +
      '<div><strong>' + esc(u.name) + '</strong><small>' + esc(EL.ROLES[u.role].label) + ' · ' + EL.short(u.wallet, 6, 4) + '</small></div></div>' +
      '<nav class="side-nav"><div class="nav-label">Workspace</div>' + nav.map((item) =>
        '<button class="nav-item' + (ui.view === item.id || (ui.view === 'receipt-detail' && item.id === 'receipts') ? ' active' : '') +
        '" data-action="navigate" data-view="' + item.id + '"><span class="nav-icon">' + item.icon + '</span>' + esc(item.label) + '</button>'
      ).join('') +
      '<div class="nav-label">Public tools</div>' +
      '<button class="nav-item' + (ui.view === 'about' ? ' active' : '') + '" data-action="navigate" data-view="about"><span class="nav-icon">ⓘ</span>About EcoLoop</button>' +
      '<button class="nav-item' + (ui.view === 'receipts' ? ' active' : '') + '" data-action="navigate" data-view="receipts"><span class="nav-icon">⌕</span>Verify a receipt</button>' +
      '</nav>' +
      '<div class="side-foot">' +
      '<button class="side-link" data-action="open-guide">▶ How to run the demo</button>' +
      '<button class="side-link subtle" data-action="open-onboarding">＋ Add demo account</button>' +
      '<button class="side-link subtle" data-action="reset-ask">↺ Reset demo data</button>' +
      '<button class="side-link logout-link" data-action="logout">↪ Log out</button>' +
      '<div class="side-version">v0.1 · Hackathon demo<br>Solana devnet · simulated</div>' +
      '</div></aside>' +
      '<div class="nav-backdrop" data-action="close-nav" aria-hidden="true"></div>' +
      '<div class="workspace"><header class="topbar">' +
      '<button class="menu-btn" data-action="toggle-nav" aria-label="Toggle menu">☰</button>' +
      '<div class="top-title"><span>' + esc(EL.ROLES[u.role].label) + ' workspace</span><strong>' + esc(title) + '</strong></div>' +
      '<div class="top-actions"><span class="net-badge"><i></i> Devnet · Demo</span>' + personSelect() +
      '<button class="icon-btn" data-action="logout" title="Log out" aria-label="Log out">↪</button>' +
      '<button class="btn btn-sm btn-dark" data-action="open-guide">Demo guide</button></div>' +
      '</header><main class="content" id="content">' + renderView(ctx) + '</main></div></div>' +
      renderModal(ctx) + renderToasts(ctx);
  }

  function renderView(ctx) {
    const ui = ctx.ui;
    switch (ui.view) {
      case 'home': return contributorHome(ctx);
      case 'new-request': return newRequest(ctx);
      case 'my-requests': return myRequests(ctx);
      case 'rewards': return rewards(ctx);
      case 'redeem': return redeem(ctx);
      case 'map': return mapView(ctx);
      case 'jobs': return jobs(ctx);
      case 'my-pickups': return myPickups(ctx);
      case 'collector-earnings': return collectorEarnings(ctx);
      case 'intake': return intake(ctx);
      case 'verify': return verifyView(ctx);
      case 'receipts': return receiptLookup(ctx);
      case 'receipt-detail': return receiptDetail(ctx);
      case 'impact': return impact(ctx);
      case 'fund': return fund(ctx);
      case 'reports': return reports(ctx);
      case 'admin': return admin(ctx);
      case 'partners': return partners(ctx);
      case 'fraud': return fraud(ctx);
      case 'activity': return activity(ctx);
      case 'about': return about(ctx);
      default: return contributorHome(ctx);
    }
  }

  /* ---------- Contributor ---------- */

  function contributorHome(ctx) {
    const u = s.currentUser();
    const st = s.userStats(u.id);
    const bal = s.pointsFor(u.id);
    const active = s.getState().requests.filter((r) => r.contributorId === u.id && ['Requested', 'Accepted', 'Picked up', 'Delivered'].indexOf(r.status) >= 0).slice(0, 3);
    const recent = s.getState().receipts.filter((r) => r.contributorId === u.id).slice(0, 3);
    return page('Hi ' + u.name.split(' ')[0] + ', let’s close the loop.',
      'Sort it, hand it over, and get proof plus rewards for every verified kilogram.',
      '<section class="hero"><div class="hero-copy"><span class="eyebrow">Waste2Value · Lagos pilot</span>' +
      '<h2>Your bottles can become <em>real value.</em></h2>' +
      '<p>Report your recyclables. A community collector picks them up. A partner recycler verifies the weight. You get a Solana-backed receipt and EcoPoints.</p>' +
      '<div class="hero-actions"><button class="btn btn-primary" data-action="navigate" data-view="new-request">Report recyclables ＋</button>' +
      '<button class="btn btn-outline" data-action="navigate" data-view="map">Find a drop-off point</button></div></div>' +
      '<div class="hero-art"><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="hero-bottle">🥤</div>' +
      '<div class="hero-leaf">♻</div><div class="hero-chip">+ ' + EL.MATERIALS.PET.rate + ' pts/kg</div></div></section>' +
      '<div class="stat-grid">' +
      statCard('EcoPoints balance', bal.toLocaleString(), 'Non-transferable rewards', '✦', 'accent') +
      statCard('Verified recovered', EL.kg(st.kg), st.receipts + ' receipts', '⚖️') +
      statCard('Impact rank', st.kg > 10 ? 'Top 10%' : 'Growing', 'Lekki Phase 1', '◔') +
      statCard('Streak', '3 weeks', 'Keep it going', '◷') +
      '</div>' +
      '<div class="two-col">' +
      '<section class="panel"><div class="panel-head"><h2>Active pickups</h2><button class="link-btn" data-action="navigate" data-view="my-requests">See all →</button></div>' +
      (active.length ? active.map((r) => requestCard(r, 'contributor')).join('') : empty('📦', 'No active pickups', 'Report your recyclables to get started.', '<button class="btn btn-primary btn-sm" data-action="navigate" data-view="new-request">Report waste</button>')) +
      '</section>' +
      '<div class="stack">' +
      '<section class="panel"><div class="panel-head"><h2>Your verified impact</h2><button class="link-btn" data-action="navigate" data-view="rewards">Rewards →</button></div>' +
      (recent.length ? recent.map((r) => '<div class="mini-row"><span class="mini-icon">' + EL.MATERIALS[r.material].icon + '</span><div><strong>' + esc(EL.MATERIALS[r.material].label) + '</strong><small>' + EL.kg(r.weightGrams / 1000) + ' · ' + EL.timeAgo(r.timestamp) + '</small></div><b>+' + r.contributorPoints + '</b></div>').join('') : empty('✦', 'No receipts yet', 'Your first verified batch will appear here.')) +
      '</section>' +
      '<section class="panel how-panel"><h2>How EcoLoop works</h2><div class="how-grid">' +
      ['📝 Report', '🛒 Collect', '⚖️ Verify', '✦ Reward'].map((x) => '<div>' + x + '</div>').join('') +
      '</div><p class="muted small">Only receipts, balances and proof hashes go on-chain. Your name, address and photos stay off-chain.</p></section>' +
      '</div></div>');
  }

  function newRequest(ctx) {
    const ui = ctx.ui;
    const photoPreview = ui.draftPhoto ? '<img src="' + esc(ui.draftPhoto) + '" alt="Photo preview">' : '<span>＋<small>Add photo</small></span>';
    return page('Report recyclables', 'Tell us what you have. A nearby collector will pick it up.',
      '<form data-form="create-request" class="form-layout">' +
      '<section class="panel form-panel"><div class="panel-head"><h2>1 · Material</h2><span class="muted small">Reward rate is per verified kg</span></div>' +
      '<div class="material-grid">' + Object.keys(EL.MATERIALS).map((k, i) => {
        const m = EL.MATERIALS[k];
        return '<label class="material-option"><input type="radio" name="material" value="' + k + '"' + (i === 0 ? ' checked' : '') + '>' +
          '<span class="m-icon">' + m.icon + '</span><strong>' + esc(m.label) + '</strong><small>' + m.rate + ' pts/kg</small></label>';
      }).join('') + '</div></section>' +
      '<section class="panel form-panel"><div class="panel-head"><h2>2 · Quantity & location</h2></div>' +
      '<div class="field-row"><label class="field"><span>Estimated weight (kg)</span><input name="estKg" type="number" min="0.5" max="1000" step="0.1" placeholder="e.g. 4.5" required></label>' +
      '<label class="field"><span>Neighbourhood</span><select name="area">' + EL.AREAS.map((a) => '<option>' + esc(a) + '</option>').join('') + '</select></label></div>' +
      '<label class="field"><span>Address or landmark</span><input name="address" placeholder="Street, block or nearest bus stop" required></label>' +
      '<label class="field"><span>Pickup window</span><input name="window" placeholder="e.g. Today, 4–6 PM" value="Today, 4–6 PM"></label>' +
      '<label class="field"><span>Photo (optional)</span><span class="photo-drop">' + photoPreview +
      '<input type="file" accept="image/*" data-change="photo" class="photo-input"></span><small class="muted">Helps the recycler verify. Images are stored off-chain.</small></label>' +
      '<label class="field"><span>Note</span><textarea name="note" rows="3" placeholder="Sorted, rinsed, dry…"></textarea></label>' +
      '<div class="form-foot"><span class="muted small">Rewards are issued only after recycler verification.</span>' +
      '<button type="submit" class="btn btn-primary">Submit pickup request</button></div>' +
      '</section></form>');
  }

  function myRequests(ctx) {
    const mine = s.getState().requests.filter((r) => r.contributorId === s.currentUser().id);
    return page('My requests', 'Track every pickup from report to verified receipt.',
      '<div class="toolbar"><div class="filter-chips">' +
      ['All', 'Requested', 'Accepted', 'Picked up', 'Verified', 'Rejected'].map((f, i) =>
        '<button class="chip' + ((ctx.ui.filter || 'All') === f ? ' active' : '') + '" data-action="filter-requests" data-filter="' + f + '">' + f + '</button>').join('') +
      '</div><button class="btn btn-primary btn-sm" data-action="navigate" data-view="new-request">＋ New request</button></div>' +
      (mine.length ? '<div class="card-list">' + mine.filter((r) => !ctx.ui.filter || ctx.ui.filter === 'All' || r.status === ctx.ui.filter).map((r) => requestCard(r, 'contributor')).join('') + '</div>' :
        empty('📦', 'No requests yet', 'Report your first batch of recyclables.', '<button class="btn btn-primary" data-action="navigate" data-view="new-request">Report waste</button>')));
  }

  function rewards(ctx) {
    const u = s.currentUser();
    const bal = s.pointsFor(u.id);
    const st = s.userStats(u.id);
    const mine = s.getState().receipts.filter((r) => r.contributorId === u.id || r.collectorId === u.id);
    const reds = s.getState().redemptions.filter((x) => x.userId === u.id);
    return page('Rewards', 'EcoPoints are non-transferable and redeemable for real value in the pilot.',
      '<section class="balance-hero"><div><span class="eyebrow">Available balance</span><div class="balance-number">' + bal.toLocaleString() + ' <small>EcoPoints</small></div>' +
      '<p>≈ ' + EL.naira(bal) + ' demo value · ' + EL.short(u.wallet, 10, 6) + '</p></div>' +
      '<div class="balance-art">✦</div><div class="balance-actions"><button class="btn btn-dark" data-action="navigate" data-view="redeem">Redeem rewards</button>' +
      '<button class="btn btn-outline" data-action="navigate" data-view="receipts">Verify a receipt</button></div></section>' +
      '<div class="stat-grid three">' +
      statCard('Verified kg', EL.kg(st.kg), 'As contributor', '⚖️') +
      statCard('Lifetime earned', st.earned.toLocaleString(), 'From ' + st.receipts + ' receipts', '✦') +
      statCard('Redeemed', reds.reduce((a, x) => a + x.points, 0).toLocaleString(), reds.length + ' redemptions', '◎') +
      '</div>' +
      '<section class="panel"><div class="panel-head"><h2>Reward history</h2><span class="muted small">On-chain receipts + simulated redemptions</span></div>' +
      (mine.length || reds.length ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Activity</th><th>Reference</th><th>Points</th><th></th></tr></thead><tbody>' +
        mine.map((r) => '<tr><td>' + EL.timeAgo(r.timestamp) + '</td><td>' + materialChip(r.material) + ' · ' + EL.kg(r.weightGrams / 1000) + '</td>' +
          '<td><code>' + esc(r.batchCode) + '</code></td><td class="positive">+' + (r.contributorId === u.id ? r.contributorPoints : r.collectorPoints) + '</td>' +
          '<td><button class="link-btn" data-action="view-receipt" data-id="' + esc(r.id) + '">Receipt</button></td></tr>').join('') +
        reds.map((x) => '<tr><td>' + EL.timeAgo(x.createdAt) + '</td><td>' + esc(x.type) + '</td><td><code>' + esc(x.reference) + '</code></td>' +
          '<td class="negative">−' + x.points + '</td><td><span class="pill status-complete">Simulated</span></td></tr>').join('') +
        '</tbody></table></div>' : empty('✦', 'Nothing here yet', 'Verify your first batch to start earning.')) +
      '</section>');
  }

  function redeem(ctx) {
    const u = s.currentUser();
    const bal = s.pointsFor(u.id);
    return page('Redeem EcoPoints', 'Simulated fulfilment for the hackathon — no real airtime or cash is sent.',
      '<div class="redeem-layout"><section class="panel form-panel"><div class="panel-head"><h2>Choose a reward</h2><span class="balance-inline">' + bal.toLocaleString() + ' pts available</span></div>' +
      '<form data-form="redeem"><div class="redeem-options">' + EL.REDEMPTION_OPTIONS.map((o, i) =>
        '<label class="redeem-option"><input type="radio" name="optionId" value="' + o.id + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span class="ro-icon">' + o.icon + '</span><span><strong>' + esc(o.label) + '</strong><small>' + esc(o.detail) + '</small></span><b>' + o.points + '</b></label>').join('') + '</div>' +
      '<label class="field"><span>Points to redeem</span><input name="points" type="number" min="100" step="100" value="500" required></label>' +
      '<div class="form-foot"><span class="muted small">Demo only · a real build would call an airtime/mobile-money API.</span>' +
      '<button class="btn btn-primary" type="submit"' + (bal < 100 ? ' disabled' : '') + '>Redeem now</button></div></form></section>' +
      '<aside class="stack"><section class="panel"><h2>Recent redemptions</h2>' +
      (s.getState().redemptions.filter((x) => x.userId === u.id).length ? s.getState().redemptions.filter((x) => x.userId === u.id).map((x) =>
        '<div class="mini-row"><span class="mini-icon">◎</span><div><strong>' + esc(x.type) + '</strong><small>' + esc(x.reference) + ' · ' + EL.timeAgo(x.createdAt) + '</small></div><b class="negative">−' + x.points + '</b></div>').join('') : empty('◎', 'No redemptions yet', 'Rewards you redeem will appear here.')) +
      '</section><section class="panel note-panel"><h2>What is EcoPoints?</h2><p>A non-transferable reward balance recorded against your embedded wallet. It cannot be traded or speculated on. Points are a sponsor-funded liability, issued only after a recycler verifies your batch.</p></section></aside></div>');
  }

  function mapView(ctx) {
    const ui = ctx.ui;
    const centres = EL.CENTRES;
    const hotspots = s.getState().hotspots;
    const selected = ui.selectedPin;
    const detail = selected && selected.kind === 'centre'
      ? centres.find((c) => c.id === selected.id)
      : hotspots.find((h) => h.id === selected.id);
    return page('Map & hotspots', 'Schematic Lagos map for the demo — no map token required.',
      '<div class="map-layout"><section class="panel map-panel"><div class="panel-head"><h2>Recycling network</h2><span class="muted small">' + centres.length + ' centres · ' + hotspots.length + ' hotspots</span></div>' +
      '<div class="map-canvas"><div class="map-grid"></div><div class="map-water"></div>' +
      centres.map((c) => '<button class="map-pin centre" style="left:' + c.x + '%;top:' + c.y + '%" data-action="map-pin" data-kind="centre" data-id="' + c.id + '" title="' + esc(c.name) + '">♻<span>' + esc(c.area) + '</span></button>').join('') +
      hotspots.map((h) => '<button class="map-pin hotspot" style="left:' + h.x + '%;top:' + h.y + '%" data-action="map-pin" data-kind="hotspot" data-id="' + h.id + '" title="' + esc(h.area) + '">⚑<span>' + esc(h.area) + '</span></button>').join('') +
      '<div class="map-legend"><span><i class="dot centre-dot"></i> Drop-off centre</span><span><i class="dot hot-dot"></i> Reported hotspot</span></div></div>' +
      (detail ? '<div class="map-detail"><strong>' + esc(detail.name || detail.area) + '</strong><p>' + esc(detail.material || detail.description) + '</p>' +
        (selected.kind === 'hotspot' ? '<button class="btn btn-sm btn-outline" data-action="upvote" data-id="' + esc(detail.id) + '">▲ Upvote (' + detail.votes + ')</button>' : '') + '</div>' : '') +
      '</section><div class="stack"><section class="panel"><div class="panel-head"><h2>Drop-off centres</h2></div>' +
      centres.map((c) => '<button class="list-row" data-action="map-pin" data-kind="centre" data-id="' + c.id + '"><span class="mini-icon">♻</span><span><strong>' + esc(c.name) + '</strong><small>' + esc(c.area) + ' · ' + esc(c.material) + '</small></span><span class="chev">›</span></button>').join('') +
      '</section><section class="panel"><div class="panel-head"><h2>Report a hotspot</h2></div>' +
      '<form data-form="add-hotspot"><label class="field"><span>Area</span><select name="area">' + EL.AREAS.map((a) => '<option>' + esc(a) + '</option>').join('') + '</select></label>' +
      '<label class="field"><span>What did you see?</span><textarea name="description" rows="3" placeholder="e.g. Overflowing bin near the market" required></textarea></label>' +
      '<label class="field"><span>Photo (optional)</span><span class="photo-drop small-drop">' + (ui.draftHotspotPhoto ? '<img src="' + esc(ui.draftHotspotPhoto) + '" alt="Preview">' : '<span>＋<small>Add photo</small></span>') +
      '<input type="file" accept="image/*" data-change="hotspot-photo" class="photo-input"></span></label>' +
      '<button type="submit" class="btn btn-primary btn-sm">Report hotspot</button></form></section></div></div>');
  }

  /* ---------- Collector ---------- */

  function distanceFor(r) {
    const base = EL.AREAS.indexOf('Yaba');
    const idx = EL.AREAS.indexOf(r.area);
    return (Math.abs(idx - base) * 1.7 + 0.8).toFixed(1);
  }

  function jobs(ctx) {
    const open = s.getState().requests.filter((r) => r.status === 'Requested')
      .sort((a, b) => Number(distanceFor(a)) - Number(distanceFor(b)));
    const active = s.getState().requests.filter((r) => r.collectorId === s.currentUser().id && ['Accepted', 'Picked up', 'Delivered'].indexOf(r.status) >= 0);
    return page('Available jobs', 'Pickups near you, sorted by distance from Yaba.',
      '<div class="stat-grid three">' +
      statCard('Open jobs', open.length, 'Across Lagos', '⌕', 'accent') +
      statCard('Your active', active.length, 'Accepted or picked up', '🛒') +
      statCard('Reputation', s.currentUser().reputation + '/100', 'Collector score', '✦') +
      '</div>' +
      sectionTitle('Nearby requests', 'Accept a job to start the pickup.', '') +
      (open.length ? '<div class="job-grid">' + open.map((r) => requestCard(r, 'collector')).join('') + '</div>' :
        empty('⌕', 'No open jobs right now', 'New requests from contributors will show up here.')) +
      (active.length ? sectionTitle('Your active pickups', 'Generate a batch code when you collect.', '') +
        '<div class="card-list">' + active.map((r) => requestCard(r, 'collector')).join('') + '</div>' : ''));
  }

  function myPickups(ctx) {
    const mine = s.getState().requests.filter((r) => r.collectorId === s.currentUser().id);
    return page('My pickups', 'Your work history and batch codes.',
      (mine.length ? '<div class="card-list">' + mine.map((r) => requestCard(r, 'collector')).join('') + '</div>' :
        empty('🛒', 'No pickups yet', 'Accept a job from Available jobs to get started.', '<button class="btn btn-primary" data-action="navigate" data-view="jobs">Browse jobs</button>')));
  }

  function collectorEarnings(ctx) {
    const u = s.currentUser();
    const st = s.userStats(u.id, 'collector');
    const mine = s.getState().receipts.filter((r) => r.collectorId === u.id);
    return page('Earnings', 'You earn 30% of the reward for every verified batch you collect.',
      '<section class="balance-hero collector"><div><span class="eyebrow">Collector balance</span><div class="balance-number">' + s.pointsFor(u.id).toLocaleString() + ' <small>EcoPoints</small></div>' +
      '<p>' + EL.short(u.wallet, 10, 6) + ' · reputation ' + u.reputation + '/100</p></div><div class="balance-art">🛒</div>' +
      '<div class="balance-actions"><button class="btn btn-dark" data-action="navigate" data-view="jobs">Find more work</button></div></section>' +
      '<div class="stat-grid three">' + statCard('Verified kg', EL.kg(st.kg), 'Delivered and verified', '⚖️') +
      statCard('Batches verified', st.receipts, 'Receipts on devnet', '◎') +
      statCard('Lifetime earned', st.earned.toLocaleString(), 'EcoPoints', '✦', 'accent') + '</div>' +
      '<section class="panel"><div class="panel-head"><h2>Verified work</h2></div>' +
      (mine.length ? '<div class="table-wrap"><table><thead><tr><th>Batch</th><th>Material</th><th>Weight</th><th>Your share</th><th>Receipt</th></tr></thead><tbody>' +
        mine.map((r) => '<tr><td><code>' + esc(r.batchCode) + '</code></td><td>' + materialChip(r.material) + '</td><td>' + EL.kg(r.weightGrams / 1000) +
          '</td><td class="positive">+' + r.collectorPoints + '</td><td><button class="link-btn" data-action="view-receipt" data-id="' + esc(r.id) + '">Open</button></td></tr>').join('') +
        '</tbody></table></div>' : empty('⚖️', 'No verified work yet', 'Complete a pickup and let the recycler verify it.')) + '</section>');
  }

  /* ---------- Recycler ---------- */

  function intake(ctx) {
    const queue = s.getState().batches.filter((b) => b.status === 'Picked up' || b.status === 'Delivered');
    const done = s.getState().batches.filter((b) => b.status === 'Verified').slice(0, 5);
    return page('Intake queue', 'Scan or enter a batch code, weigh the material, then approve.',
      '<div class="scan-hero"><div><span class="eyebrow">Ready to verify</span><h2>' + queue.length + ' batch' + (queue.length === 1 ? '' : 'es') + ' awaiting intake</h2>' +
      '<p>Verification is the trust anchor. Rewards only trigger after you approve.</p></div>' +
      '<button class="btn btn-primary" data-action="navigate" data-view="verify">Open verifier →</button></div>' +
      sectionTitle('Awaiting verification', 'Batches handed over by collectors.', '') +
      (queue.length ? '<div class="table-wrap panel"><table><thead><tr><th>Batch code</th><th>From</th><th>Material</th><th>Est. kg</th><th>Status</th><th></th></tr></thead><tbody>' +
        queue.map((b) => {
          const r = s.request(b.requestId);
          return '<tr><td><code class="code-lg">' + esc(b.code) + '</code></td><td>' + esc(s.userName(b.collectorId)) + '</td>' +
            '<td>' + (r ? materialChip(r.material) : '—') + '</td><td>' + (r ? r.estKg : '—') + '</td><td>' + statusPill(b.status) + '</td>' +
            '<td><button class="btn btn-sm btn-primary" data-action="scan-code" data-code="' + esc(b.code) + '">Verify</button></td></tr>';
        }).join('') + '</tbody></table></div>' : empty('✓', 'Queue is clear', 'New batches will appear here after pickup.')) +
      (done.length ? sectionTitle('Recently verified', 'Receipts are permanent and publicly checkable.', '') +
        '<div class="receipt-grid-list">' + done.slice(0, 3).map((b) => {
          const rc = s.receipt(b.code);
          return rc ? receiptCard(rc, true) : '';
        }).join('') + '</div>' : ''));
  }

  function verifyView(ctx) {
    const ui = ctx.ui;
    const b = ui.scannedCode ? s.batch(ui.scannedCode) : null;
    if (!b) {
      return page('Verify batch', 'Scan the collector’s batch QR, or type the code manually.',
        '<div class="verify-layout"><section class="panel scan-panel"><div class="scan-frame"><div class="scan-corner tl"></div><div class="scan-corner tr"></div>' +
        '<div class="scan-corner bl"></div><div class="scan-corner br"></div><div class="scan-symbol">▣</div></div>' +
        '<h2>Batch code</h2><p class="muted">Demo QR codes are visual only — enter the 8-character code below.</p>' +
        '<form data-form="scan-batch"><label class="field"><span>Code</span><input name="code" placeholder="ECO-4821" value="' + esc(ui.verifyCode || '') + '" required autocomplete="off"></label>' +
        '<button class="btn btn-primary" type="submit">Look up batch</button></form></section>' +
        '<aside class="panel note-panel"><h2>Before you approve</h2><ul class="check-list"><li>Confirm the material matches what was collected</li><li>Weigh on a calibrated scale</li><li>Check for contamination or mixed material</li><li>Approve only after the batch is actually received</li></ul>' +
        '<div class="inline-note">The blockchain cannot see the bottle. Your signature is what makes the receipt credible.</div></aside></div>');
    }

    const r = s.request(b.requestId);
    const est = r ? r.estKg : 0;
    return page('Verify batch ' + esc(b.code), 'Review the handover, then record the verified weight.',
      '<div class="verify-layout"><section class="panel form-panel"><div class="panel-head"><h2>Batch details</h2>' +
      '<button class="link-btn" data-action="clear-scan">Change batch</button></div>' +
      '<div class="detail-grid"><div><small>Collected by</small><strong>' + esc(s.userName(b.collectorId)) + '</strong></div>' +
      '<div><small>Contributor</small><strong>' + esc(s.userName(r && r.contributorId)) + '</strong></div>' +
      '<div><small>Reported material</small><strong>' + (r ? materialChip(r.material) : '—') + '</strong></div>' +
      '<div><small>Estimated weight</small><strong>' + esc(est) + ' kg</strong></div>' +
      '<div><small>Area</small><strong>' + esc(r ? r.area : '—') + '</strong></div>' +
      '<div><small>Current status</small><strong>' + statusPill(b.status) + '</strong></div></div>' +
      (r && r.photo ? '<div class="evidence-photo"><img src="' + esc(r.photo) + '" alt="Pickup evidence"></div>' : '<div class="inline-note">No photo was attached to this pickup.</div>') +
      '</section><section class="panel form-panel"><div class="panel-head"><h2>Weigh & approve</h2></div>' +
      '<form data-form="verify-batch"><input type="hidden" name="code" value="' + esc(b.code) + '">' +
      '<div class="field-row"><label class="field"><span>Verified weight (kg)</span><input name="verifiedKg" type="number" min="0.1" max="5000" step="0.1" value="' + esc(est) + '" required></label>' +
      '<label class="field"><span>Material grade</span><select name="grade"><option>Clean & sorted</option><option>Sorted, lightly contaminated</option><option>Mixed material</option><option>Rejected — contaminated</option></select></label></div>' +
      '<label class="field"><span>Confirmed material</span><select name="material">' + Object.keys(EL.MATERIALS).map((k) =>
        '<option value="' + k + '"' + (r && r.material === k ? ' selected' : '') + '>' + esc(EL.MATERIALS[k].label) + ' · ' + EL.MATERIALS[k].rate + ' pts/kg</option>').join('') + '</select></label>' +
      '<div class="reward-preview" id="reward-preview"><span>Live reward estimate</span><strong>0 pts</strong></div>' +
      '<div class="form-foot"><button type="button" class="btn btn-outline-danger" data-action="reject-ask" data-code="' + esc(b.code) + '">Reject batch</button>' +
      '<button type="submit" class="btn btn-primary">Approve & mint receipt</button></div></form>' +
      '<div class="demo-note">Approval writes a simulated Solana receipt with a real SHA-256 evidence hash and issues sponsor-funded points.</div>' +
      '</section></div>');
  }

  /* ---------- Receipt tools ---------- */

  function receiptLookup(ctx) {
    const ui = ctx.ui;
    const result = ui.lookupResult;
    return page('Verify a receipt', 'Anyone can check a receipt by batch code, receipt ID or transaction signature.',
      '<section class="lookup-hero"><form data-form="lookup-receipt"><label class="field"><span>Receipt reference</span>' +
      '<input name="query" placeholder="ECO-2284 or signature" value="' + esc(ui.lookupQuery || '') + '" required></label>' +
      '<button class="btn btn-primary" type="submit">Verify</button></form>' +
      '<p class="muted small">Demo data: try <code>ECO-2284</code>, <code>ECO-7710</code> or a signature from any receipt below.</p></section>' +
      (result === false ? empty('⌕', 'No receipt found', 'Check the code and try again.') : '') +
      (result && typeof result === 'object' ? receiptCard(result) : '') +
      sectionTitle('Recent verified receipts', 'Permanent proof of recovered material.', '') +
      (s.getState().receipts.length ? '<div class="table-wrap panel"><table><thead><tr><th>Batch</th><th>Material</th><th>Weight</th><th>Verified</th><th>Points</th><th></th></tr></thead><tbody>' +
        s.getState().receipts.map((r) => '<tr><td><code>' + esc(r.batchCode) + '</code></td><td>' + materialChip(r.material) + '</td>' +
          '<td>' + EL.kg(r.weightGrams / 1000) + '</td><td>' + EL.timeAgo(r.timestamp) + '</td><td>' + r.totalPoints + '</td>' +
          '<td><button class="link-btn" data-action="view-receipt" data-id="' + esc(r.id) + '">Open</button></td></tr>').join('') +
        '</tbody></table></div>' : empty('◎', 'No receipts yet', 'Verify a batch to create the first one.')));
  }

  function receiptDetail(ctx) {
    const r = s.receipt(ctx.ui.selectedReceiptId);
    if (!r) return page('Receipt not found', '', empty('⌕', 'No receipt found', 'Use the receipt lookup to find a valid reference.',
      '<button class="btn btn-primary" data-action="navigate" data-view="receipts">Open lookup</button>'));
    return page('Receipt ' + esc(r.batchCode), 'Public proof · recorded on Solana devnet (simulated).',
      '<div class="receipt-detail-wrap">' + receiptCard(r) +
      '<aside class="stack"><section class="panel"><h2>Proof packet</h2>' +
      '<div class="proof-item"><small>Network</small><strong>Solana devnet</strong></div>' +
      '<div class="proof-item"><small>Receipt ID</small><code>' + esc(r.id) + '</code></div>' +
      '<div class="proof-item"><small>Evidence hash</small><code>' + esc(r.evidenceHash) + '</code></div>' +
      '<div class="proof-item"><small>Tx signature</small><code>' + esc(r.signature) + '</code></div>' +
      '<div class="proof-item"><small>Recorded</small><strong>' + EL.dateTime(r.timestamp) + '</strong></div>' +
      '<button class="btn btn-outline btn-sm" data-action="copy-proof" data-id="' + esc(r.id) + '">Copy public proof link</button>' +
      '</section><section class="panel note-panel"><h2>What is on-chain?</h2><p>Batch ID, material code, verified weight, recycler and wallet pubkeys, evidence hash, timestamp and reward amounts. Names, addresses, photos and fraud signals stay off-chain.</p></section></aside></div>');
  }

  /* ---------- Sponsor ---------- */

  function impact(ctx) {
    const st = s.stats();
    const max = Math.max.apply(null, Object.values(st.byMaterial).concat([1]));
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('en-NG', { weekday: 'short' });
      const kgDay = s.getState().receipts.filter((r) => {
        const rd = new Date(r.timestamp); rd.setHours(0, 0, 0, 0);
        return rd.getTime() === d.getTime();
      }).reduce((a, r) => a + r.weightGrams / 1000, 0);
      days.push({ label, kg: kgDay });
    }
    const maxDay = Math.max.apply(null, days.map((d) => d.kg).concat([1]));
    return page('Impact dashboard', 'Live metrics calculated from verified receipts only.',
      '<div class="impact-banner"><div><span class="eyebrow">GreenWave Foods · funded impact</span><h2>Verified recovery in Lagos</h2>' +
      '<p>Every number below links back to a receipt. No self-reported volumes.</p></div><div class="impact-ring"><strong>' + EL.kg(st.kg) + '</strong><small>recovered</small></div></div>' +
      '<div class="stat-grid">' +
      statCard('Verified receipts', st.receipts, 'Unique on-chain proofs', '◎', 'accent') +
      statCard('EcoPoints issued', st.issued.toLocaleString(), 'From funded pool', '✦') +
      statCard('Contributors', st.contributors, 'Earned rewards', '🏠') +
      statCard('Collectors', st.collectors, 'Verified work', '🛒') +
      '</div>' +
      '<div class="two-col charts"><section class="panel"><div class="panel-head"><h2>Recovered by material</h2><span class="muted small">kg verified</span></div>' +
      Object.keys(EL.MATERIALS).map((k) => {
        const v = st.byMaterial[k] || 0;
        return '<div class="bar-row"><span class="bar-label">' + EL.MATERIALS[k].icon + ' ' + esc(EL.MATERIALS[k].short) + '</span>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + Math.max(2, (v / max) * 100) + '%;background:' + EL.MATERIALS[k].color + '"></div></div><b>' + v.toFixed(1) + '</b></div>';
      }).join('') + '</section>' +
      '<section class="panel"><div class="panel-head"><h2>Last 7 days</h2><span class="muted small">kg per day</span></div>' +
      '<div class="chart-bars">' + days.map((d) => '<div class="chart-col"><div class="chart-bar" style="height:' + Math.max(4, (d.kg / maxDay) * 100) + '%"><span>' + d.kg.toFixed(1) + '</span></div><small>' + esc(d.label) + '</small></div>').join('') + '</div>' +
      '<div class="inline-note">Seeded demo data spans the last few days. New verifications update this chart immediately.</div></section></div>' +
      sectionTitle('Verified receipts', 'Open any receipt to see its proof packet.', '<button class="btn btn-sm btn-outline" data-action="navigate" data-view="reports">Export report ↓</button>') +
      '<div class="table-wrap panel"><table><thead><tr><th>Batch</th><th>Material</th><th>Weight</th><th>Contributor</th><th>Points</th><th>Proof</th></tr></thead><tbody>' +
      s.getState().receipts.map((r) => '<tr><td><code>' + esc(r.batchCode) + '</code></td><td>' + materialChip(r.material) + '</td>' +
        '<td>' + EL.kg(r.weightGrams / 1000) + '</td><td>' + esc(s.userName(r.contributorId)) + '</td><td>' + r.totalPoints + '</td>' +
        '<td><button class="link-btn" data-action="view-receipt" data-id="' + esc(r.id) + '">View</button></td></tr>').join('') +
      '</tbody></table></div>');
  }

  function fund(ctx) {
    const st = s.stats();
    const pct = Math.min(100, Math.max(0, (st.poolBalance / 200000) * 100));
    return page('Reward pool', 'Sponsor-funded balance that backs every EcoPoint issued.',
      '<div class="two-col"><section class="panel form-panel"><div class="panel-head"><h2>Pool balance</h2><span class="muted small">' + esc(s.getState().pool.sponsoredBy) + '</span></div>' +
      '<div class="pool-number">' + st.poolBalance.toLocaleString() + ' <small>pts</small></div>' +
      '<div class="pool-track"><div style="width:' + pct + '%"></div></div>' +
      '<div class="pool-meta"><span>Remaining</span><span>Target 200,000</span></div>' +
      '<form data-form="fund-pool"><label class="field"><span>Add funding (points)</span><input name="amount" type="number" min="1000" step="1000" value="10000" required></label>' +
      '<button class="btn btn-primary" type="submit">Fund pool</button></form>' +
      '<div class="demo-note">Simulated funding. In production this would be an on-chain deposit with a sponsor authority.</div></section>' +
      '<div class="stack"><section class="panel"><h2>Issuance summary</h2>' +
      '<div class="detail-grid"><div><small>Total issued</small><strong>' + st.issued.toLocaleString() + '</strong></div>' +
      '<div><small>Receipts</small><strong>' + st.receipts + '</strong></div>' +
      '<div><small>Status</small><strong>' + (s.getState().pool.paused ? 'Paused by admin' : 'Active') + '</strong></div>' +
      '<div><small>Network</small><strong>Solana devnet</strong></div></div></section>' +
      '<section class="panel"><h2>Funding activity</h2>' + s.getState().activity.filter((a) => a.type === 'pool').slice(0, 5).map((a) =>
        '<div class="mini-row"><span class="mini-icon">◈</span><div><strong>' + esc(a.text) + '</strong><small>' + EL.timeAgo(a.createdAt) + '</small></div></div>').join('') + '</section></div></div>');
  }

  function reports(ctx) {
    const st = s.stats();
    return page('Reports', 'Export verified receipts with proof links for EPR and sustainability reporting.',
      '<div class="two-col"><section class="panel"><div class="panel-head"><h2>Report preview</h2><span class="muted small">' + st.receipts + ' rows</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Batch</th><th>Material</th><th>kg</th><th>Hash</th></tr></thead><tbody>' +
      s.getState().receipts.map((r) => '<tr><td><code>' + esc(r.batchCode) + '</code></td><td>' + esc(EL.MATERIALS[r.material].label) + '</td>' +
        '<td>' + (r.weightGrams / 1000).toFixed(2) + '</td><td><code>' + esc(EL.short(r.evidenceHash, 10, 6)) + '</code></td></tr>').join('') +
      '</tbody></table></div></section><aside class="stack"><section class="panel"><h2>Export CSV</h2><p class="muted">Includes batch, material, weight, participants, timestamp, points, evidence hash and simulated signature.</p>' +
      '<button class="btn btn-primary" data-action="export-report">Download report ↓</button></section>' +
      '<section class="panel note-panel"><h2>Audit-ready by design</h2><p>Each row points to a verifiable receipt. Sponsors can share a public proof link without exposing contributor addresses or photos.</p></section></aside></div>');
  }

  /* ---------- Admin ---------- */

  function admin(ctx) {
    const st = s.stats();
    const paused = s.getState().pool.paused;
    return page('Control centre', 'Programme controls for the EcoLoop operations team.',
      '<div class="admin-grid"><section class="panel"><div class="panel-head"><h2>Reward issuance</h2>' + statusPill(paused ? 'Paused' : 'Active') + '</div>' +
      '<p class="muted">Pause new point issuance without stopping receipt recording. Useful while investigating suspicious activity.</p>' +
      '<button class="btn ' + (paused ? 'btn-primary' : 'btn-outline-danger') + '" data-action="toggle-pause">' + (paused ? 'Resume rewards' : 'Pause rewards') + '</button></section>' +
      '<section class="panel"><div class="panel-head"><h2>Programme snapshot</h2></div>' +
      '<div class="detail-grid"><div><small>Receipts</small><strong>' + st.receipts + '</strong></div><div><small>kg verified</small><strong>' + st.kg.toFixed(1) + '</strong></div>' +
      '<div><small>Points issued</small><strong>' + st.issued.toLocaleString() + '</strong></div><div><small>Open flags</small><strong>' + s.computedFlags().filter((f) => f.status !== 'Cleared').length + '</strong></div></div></section>' +
      '<section class="panel form-panel span-two"><div class="panel-head"><h2>Reward rates</h2><span class="muted small">EcoPoints per verified kg</span></div>' +
      '<form data-form="save-rates"><div class="rates-grid">' + Object.keys(EL.MATERIALS).map((k) =>
        '<label class="field"><span>' + EL.MATERIALS[k].icon + ' ' + esc(EL.MATERIALS[k].label) + '</span>' +
        '<input name="' + k + '" type="number" min="0" max="1000" value="' + s.getState().pool.rates[k] + '"></label>').join('') + '</div>' +
      '<button class="btn btn-primary" type="submit">Save rates</button></form></section></div>');
  }

  function partners(ctx) {
    const recyclers = s.getState().users.filter((u) => u.role === 'recycler');
    return page('Partners', 'Registered recyclers are the verification authorities in the demo.',
      '<div class="partner-grid">' + recyclers.map((u) => '<section class="panel partner-card"><div class="partner-avatar">' + esc(u.name.charAt(0)) + '</div>' +
        '<h2>' + esc(u.name) + '</h2><p class="muted">' + esc(u.contact) + '</p>' +
        '<div class="detail-grid"><div><small>Wallet</small><strong>' + EL.short(u.wallet, 10, 6) + '</strong></div>' +
        '<div><small>Status</small><strong>' + statusPill(u.active ? 'Active' : 'Inactive') + '</strong></div></div>' +
        '<button class="btn btn-sm ' + (u.active ? 'btn-outline-danger' : 'btn-primary') + '" data-action="toggle-recycler" data-id="' + esc(u.id) + '">' +
        (u.active ? 'Deactivate' : 'Activate') + '</button></section>').join('') +
      '</div>' + sectionTitle('Other network members', 'Contributors and collectors are provisioned off-chain.', '') +
      '<div class="table-wrap panel"><table><thead><tr><th>Name</th><th>Role</th><th>Contact</th><th>Wallet</th><th>Reputation</th></tr></thead><tbody>' +
      s.getState().users.filter((u) => ['contributor', 'collector', 'sponsor'].indexOf(u.role) >= 0).map((u) =>
        '<tr><td>' + esc(u.name) + '</td><td>' + esc(EL.ROLES[u.role].label) + '</td><td>' + esc(u.contact) + '</td>' +
        '<td><code>' + EL.short(u.wallet, 9, 5) + '</code></td><td>' + u.reputation + '</td></tr>').join('') +
      '</tbody></table></div>');
  }

  function fraud(ctx) {
    const flags = s.computedFlags();
    return page('Fraud monitor', 'Signals are off-chain and never written to the receipt.',
      '<div class="stat-grid three">' + statCard('Open signals', flags.filter((f) => f.status !== 'Cleared').length, 'Needs review', '⚑') +
      statCard('Rejected batches', s.getState().batches.filter((b) => b.status === 'Rejected').length, 'No rewards issued', '⊘') +
      statCard('Controls', '5 active', 'QR, caps, verifier, photos, pause', '🛡️', 'accent') + '</div>' +
      sectionTitle('Review queue', 'Auto-flags use estimate vs verified weight and manual reports.', '') +
      (flags.length ? '<div class="card-list">' + flags.map((f) => '<article class="panel flag-row"><span class="flag-icon">⚑</span>' +
        '<div><strong>' + esc(f.batchCode) + '</strong><p>' + esc(f.reason) + '</p><small>' + EL.timeAgo(f.createdAt || Date.now()) + '</small></div>' +
        '<div class="flag-actions">' + statusPill(f.status) +
        (f.status !== 'Cleared' ? '<button class="btn btn-sm btn-outline" data-action="dismiss-flag" data-id="' + esc(f.id) + '">Clear</button>' : '') + '</div></article>').join('') + '</div>' :
        empty('✓', 'No signals', 'Nothing suspicious in the current demo data.')) +
      '<section class="panel note-panel"><h2>Anti-fraud controls in this demo</h2><p>Rewards only after recycler verification, one-time batch codes, photo evidence, estimate-vs-verified flags, reputation scores and an admin pause switch. Duplicate-image detection and daily caps are roadmap items.</p></section>');
  }

  function activity(ctx) {
    return page('Activity log', 'Every meaningful action in the demo, newest first.',
      '<section class="panel"><div class="table-wrap">' + s.getState().activity.map((a) =>
        '<div class="activity-row"><span class="activity-dot ' + esc(a.type) + '"></span><div><strong>' + esc(a.text) + '</strong><small>' + EL.timeAgo(a.createdAt) + '</small></div>' +
        '<span class="pill status-' + esc(a.type) + '">' + esc(a.type) + '</span></div>').join('') + '</div></section>');
  }

  /* ---------- About ---------- */

  function about(ctx) {
    const st = s.stats();
    return page('About EcoLoop', 'Verified recycling receipts on Solana that turn household waste into rewards.',
      '<section class="about-hero"><div><span class="eyebrow">Waste2Value · Closing the loop</span>' +
      '<h2>Why this exists</h2><p>In dense cities like Lagos, recyclable waste is dumped, burned or left in drains. Households have no easy way to hand it over, collectors go unrecorded and underpaid, and companies cannot prove the recovery they fund. The missing piece is cheap, trustworthy measurement.</p>' +
      '<p>EcoLoop closes that gap: a resident reports, a collector recovers, a recycler verifies, and the chain records the result.</p></div>' +
      '<div class="about-stat"><strong>' + st.kg.toFixed(1) + ' kg</strong><span>verified in this demo</span><small>' + st.receipts + ' receipts · ' + st.contributors + ' contributors</small></div></section>' +
      '<div class="about-grid">' +
      '<section class="panel"><span class="about-num">01</span><h2>Report</h2><p>Contributors log material type, estimated weight, location and a photo. Hotspots can be flagged by anyone.</p></section>' +
      '<section class="panel"><span class="about-num">02</span><h2>Collect</h2><p>Nearby collectors accept jobs, pick up the material and receive a one-time batch code.</p></section>' +
      '<section class="panel"><span class="about-num">03</span><h2>Verify</h2><p>The recycler weighs the batch and signs off. Rewards are issued only after this step.</p></section>' +
      '<section class="panel"><span class="about-num">04</span><h2>Reward & prove</h2><p>Points are split 70% contributor / 30% collector, redeemable for airtime, data or vouchers. Sponsors get auditable impact.</p></section>' +
      '</div>' +
      '<div class="two-col"><section class="panel"><h2>What is on-chain</h2><ul class="check-list"><li>Batch ID, material code and verified weight in grams</li>' +
      '<li>Recycler, contributor and collector wallet public keys</li><li>Evidence hash, timestamp and reward amounts</li><li>Sponsor-funded pool balance and payout history</li></ul>' +
      '<p class="muted small">Receipts use PDAs for this MVP; compressed NFTs are the scale-up path.</p></section>' +
      '<section class="panel"><h2>What stays off-chain</h2><ul class="check-list"><li>Names, phone numbers and email addresses</li><li>Pickup addresses, routes and photos</li><li>Fraud signals, reputation rules and internal notes</li></ul>' +
      '<div class="inline-note">We say it plainly: blockchain does not solve the oracle problem. The trusted recycler weigh-in does. The chain makes that result transparent and permanent.</div></section></div>' +
      sectionTitle('Who it serves', 'A four-sided marketplace with one shared proof layer.', '') +
      '<div class="about-roles">' + Object.keys(EL.ROLES).map((r) => '<div class="about-role"><span>' + EL.ROLES[r].icon + '</span><div><strong>' + esc(EL.ROLES[r].label) + '</strong><small>' + esc(EL.ROLES[r].blurb) + '</small></div></div>').join('') + '</div>' +
      '<div class="two-col" style="margin-top:18px"><section class="panel note-panel"><h2>Business model</h2><p>Corporate sustainability programmes fund reward pools and buy verified reports. Recyclers pay a sourcing fee for steady, sorted supply. Estates, schools and local governments subscribe. Anonymised flow data supports EPR reporting.</p></section>' +
      '<section class="panel note-panel"><h2>Roadmap</h2><p>Pilot in one Lagos neighbourhood, then USSD/WhatsApp access and mobile-money payouts, then multi-city compressed-NFT receipts and EPR-ready reporting. No speculative token, no public sale.</p></section></div>');
  }

  /* ---------- Modals + toasts ---------- */

  function renderModal(ctx) {
    const ui = ctx.ui;
    if (!ui.modal) return '';
    let body = '';
    let title = '';
    if (ui.modal.type === 'guide') {
      title = 'Run the 3-minute demo';
      body = '<p class="muted small">Start by registering (or logging in if you already have an account). Use “About EcoLoop” in the sidebar for the project background.</p>' +
        '<ol class="guide-list">' +
        '<li><strong>Register or log in.</strong> Choose a role, then use the “Viewing as” dropdown to switch demo personas.</li>' +
        '<li><strong>Chidi reports bottles.</strong> Switch to Chidi Okafor → Report waste → submit a PET pickup.</li>' +
        '<li><strong>Ngozi collects.</strong> Switch to Ngozi Adeyemi → Available jobs → Accept → Mark picked up → copy the batch code.</li>' +
        '<li><strong>Recycler verifies.</strong> Switch to Lagos Recycling Hub → Verify batch → enter the code → weigh → Approve.</li>' +
        '<li><strong>Proof appears.</strong> Open the receipt, copy the proof link and check the evidence hash.</li>' +
        '<li><strong>Rewards land.</strong> Switch back to Chidi → Rewards → Redeem ₦500 airtime.</li>' +
        '<li><strong>Sponsor sees impact.</strong> Switch to GreenWave Foods → Impact dashboard → export a report.</li>' +
        '</ol><div class="inline-note">Use the “Viewing as” dropdown to switch personas instantly. Log out with the ↪ button in the top bar.</div>' +
        '<button class="btn btn-primary modal-close">Got it</button>';
    } else if (ui.modal.type === 'reset') {
      title = 'Reset demo data?';
      body = '<p class="muted">This restores the seeded Chidi, Ngozi, recycler, sponsor and admin data. Your local changes will be lost.</p>' +
        '<div class="modal-actions"><button class="btn btn-outline modal-close">Cancel</button>' +
        '<button class="btn btn-danger" data-action="confirm-reset">Reset data</button></div>';
    } else if (ui.modal.type === 'reject') {
      title = 'Reject batch ' + esc(ui.modal.code || '');
      body = '<form data-form="reject-batch"><input type="hidden" name="code" value="' + esc(ui.modal.code || '') + '">' +
        '<label class="field"><span>Reason</span><textarea name="reason" rows="3" required placeholder="Contaminated material, weight mismatch…"></textarea></label>' +
        '<div class="modal-actions"><button type="button" class="btn btn-outline modal-close">Cancel</button>' +
        '<button type="submit" class="btn btn-danger">Reject batch</button></div></form>';
    } else if (ui.modal.type === 'qr') {
      const code = ui.modal.code || '';
      body = '<div class="qr-modal"><img src="' + EL.qrSvg(code) + '" alt="Batch QR"><strong>' + esc(code) + '</strong>' +
        '<p class="muted">Show this to the recycler at the weigh-in point, or give them the code.</p>' +
        '<button class="btn btn-primary btn-sm" data-action="copy-code" data-code="' + esc(code) + '">Copy code</button></div>';
    } else if (ui.modal.type === 'onboarding') {
      title = 'Create a demo account';
      body = '<p class="muted">An embedded wallet is generated invisibly. No seed phrase, no crypto experience needed.</p>' +
        '<form data-form="create-account"><label class="field"><span>Name</span><input name="name" placeholder="e.g. Ada Okafor" required></label>' +
        '<label class="field"><span>Phone or email</span><input name="contact" placeholder="ada@example.com" required></label>' +
        '<label class="field"><span>Role</span><select name="role"><option value="contributor">Contributor</option><option value="collector">Collector</option></select></label>' +
        '<div class="modal-actions"><button type="button" class="btn btn-outline modal-close">Cancel</button>' +
        '<button type="submit" class="btn btn-primary">Create account</button></div></form>';
    }
    return '<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h2>' + esc(title) + '</h2><button class="modal-x" data-action="close-modal">×</button></div>' +
      '<div class="modal-body">' + body + '</div></div></div>';
  }

  function renderToasts(ctx) {
    return '<div class="toast-stack">' + (ctx.ui.toasts || []).map((t) =>
      '<div class="toast ' + esc(t.type || 'info') + '"><span class="toast-icon">' + (t.type === 'error' ? '⚠' : t.type === 'success' ? '✓' : '✦') + '</span>' +
      '<span>' + esc(t.text) + '</span><button data-action="dismiss-toast" data-id="' + esc(t.id) + '">×</button></div>').join('') + '</div>';
  }

  window.EL.views = { NAV, DEFAULT_VIEW, VIEW_TITLES, renderShell, renderAuth, renderView, receiptCard, requestCard, statusPill, materialChip };
})();
