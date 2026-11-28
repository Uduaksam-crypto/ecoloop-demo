/* EcoLoop demo app wiring: hash routing, delegated events, clipboard and CSV export. */
(function () {
  'use strict';

  const EL = window.EL;
  const s = EL.store;
  const api = EL.api;
  const auth = EL.auth;
  const v = EL.views;

  function readRoute() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/');
    if (parts[0] === 'receipt' && parts[1]) return { view: 'receipt-detail', id: decodeURIComponent(parts[1]), filter: null };
    if (parts[0] === 'view' && parts[1]) return { view: decodeURIComponent(parts[1]), id: null, filter: null };
    return { view: v.DEFAULT_VIEW[s.currentUser().role] || 'home', id: null, filter: null };
  }

  const initial = readRoute();
  const ui = {
    view: initial.view,
    selectedReceiptId: initial.id,
    filter: 'All',
    modal: null,
    toasts: [],
    draftPhoto: null,
    draftHotspotPhoto: null,
    scannedCode: null,
    verifyCode: '',
    lookupQuery: '',
    lookupResult: null,
    selectedPin: null,
    auth: { mode: 'register', error: '', contact: '' }
  };

  const appRoot = document.getElementById('app');

  function syncMenuButton() {
    const btn = document.querySelector('.menu-btn');
    if (!btn) return;
    const open = document.body.classList.contains('nav-open');
    btn.textContent = open ? '×' : '☰';
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Toggle menu');
    btn.setAttribute('title', open ? 'Close menu' : 'Toggle menu');
  }

  function setNavOpen(open) {
    document.body.classList.toggle('nav-open', !!open);
    syncMenuButton();
  }

  function render() {
    appRoot.innerHTML = auth.isAuthenticated() ? v.renderShell({ ui }) : v.renderAuth({ ui });
    syncMenuButton();
  }

  function routeHash(view, id) {
    return view === 'receipt-detail' && id ? '#/receipt/' + encodeURIComponent(id) : '#/view/' + encodeURIComponent(view);
  }

  function navigate(view, id) {
    setNavOpen(false);
    ui.view = view;
    if (view === 'receipt-detail') ui.selectedReceiptId = id || null;
    else ui.selectedReceiptId = null;
    const target = routeHash(view, id);
    if (window.location.hash !== target) window.location.hash = target;
    else render();
  }

  function toast(text, type) {
    const t = { id: EL.uid('toast'), text, type: type || 'info' };
    ui.toasts.unshift(t);
    ui.toasts = ui.toasts.slice(0, 4);
    render();
    window.setTimeout(() => {
      ui.toasts = ui.toasts.filter((x) => x.id !== t.id);
      render();
    }, 4200);
  }

  function closeModal() { ui.modal = null; render(); }

  async function copyText(text, label) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text); ok = true;
      }
    } catch (_) { /* fallback below */ }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) { ok = false; }
    }
    toast(ok ? (label || 'Copied') : 'Copy unavailable — select the text manually', ok ? 'success' : 'error');
  }

  function proofLink(id) {
    const base = window.location.href.split('#')[0];
    return base + '#/receipt/' + encodeURIComponent(id);
  }

  function downloadCsv() {
    const rows = s.exportRows();
    if (!rows.length) return toast('No verified receipts to export', 'error');
    const keys = Object.keys(rows[0]);
    const quote = (value) => '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"';
    const csv = keys.join(',') + '\r\n' + rows.map((r) => keys.map((k) => quote(r[k])).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ecoloop-impact-report.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Report downloaded with ' + rows.length + ' verified receipts', 'success');
  }

  function updateRewardPreview() {
    const form = document.querySelector('[data-form="verify-batch"]');
    const out = document.getElementById('reward-preview');
    if (!form || !out) return;
    const kg = Number(form.elements.verifiedKg.value) || 0;
    const mat = form.elements.material.value;
    const rate = s.getState().pool.rates[mat] || 0;
    const total = EL.rewardFor(kg, mat, s.getState().pool.rates);
    const split = EL.splitReward(total);
    out.innerHTML = '<span>Live reward estimate · ' + rate + ' pts/kg</span><strong>' + total.toLocaleString() + ' pts</strong>' +
      '<small>Contributor ' + split.contributor + ' · Collector ' + split.collector + '</small>';
  }

  s.subscribe(render);

  window.addEventListener('hashchange', () => {
    const route = readRoute();
    setNavOpen(false);
    ui.view = route.view;
    ui.selectedReceiptId = route.id;
    render();
    updateRewardPreview();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
      setNavOpen(false);
    }
  });

  document.addEventListener('click', async (event) => {
    const modalClose = event.target.closest('.modal-close');
    if (modalClose) { closeModal(); return; }

    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;

    if (action === 'close-modal') {
      if (el.classList.contains('modal-backdrop') && event.target !== el) return;
      closeModal(); return;
    }
    if (action === 'auth-mode') {
      ui.auth.mode = el.dataset.mode === 'login' ? 'login' : 'register';
      ui.auth.error = '';
      render(); return;
    }
    if (action === 'fill-demo-login') {
      const form = document.querySelector('[data-form="login"]');
      if (form) {
        form.elements.contact.value = auth.demoLogin.email;
        form.elements.password.value = auth.demoLogin.password;
        ui.auth.contact = auth.demoLogin.email;
        ui.auth.error = '';
        const err = document.querySelector('.auth-error');
        if (err) err.remove();
      }
      return;
    }
    if (action === 'logout') {
      await auth.logout();
      ui.modal = null;
      ui.auth.mode = auth.hasAccounts() ? 'login' : 'register';
      ui.auth.error = '';
      ui.auth.contact = '';
      toast('You have been logged out', 'info');
      return;
    }
    if (action === 'toggle-nav') { setNavOpen(!document.body.classList.contains('nav-open')); return; }
    if (action === 'close-nav') { setNavOpen(false); return; }
    if (action === 'navigate') { navigate(el.dataset.view); return; }
    if (action === 'open-guide') { ui.modal = { type: 'guide' }; render(); return; }
    if (action === 'open-onboarding') { ui.modal = { type: 'onboarding' }; render(); return; }
    if (action === 'reset-ask') { ui.modal = { type: 'reset' }; render(); return; }
    if (action === 'confirm-reset') {
      await auth.reset();
      ui.modal = null; ui.filter = 'All'; ui.scannedCode = null; ui.lookupResult = null;
      ui.auth.mode = 'register'; ui.auth.error = ''; ui.auth.contact = '';
      toast('Demo data restored — register again to continue', 'success'); navigate('home'); return;
    }
    if (action === 'dismiss-toast') {
      ui.toasts = ui.toasts.filter((t) => t.id !== el.dataset.id); render(); return;
    }
    if (action === 'filter-requests') { ui.filter = el.dataset.filter; render(); return; }
    if (action === 'map-pin') {
      ui.selectedPin = { kind: el.dataset.kind, id: el.dataset.id }; render(); return;
    }
    if (action === 'upvote') {
      await s.upvoteHotspot(el.dataset.id); toast('Hotspot upvoted', 'success'); return;
    }
    if (action === 'show-qr') { ui.modal = { type: 'qr', code: el.dataset.code }; render(); return; }
    if (action === 'copy-code') { copyText(el.dataset.code, 'Batch code copied'); return; }
    if (action === 'copy-proof') {
      const r = s.receipt(el.dataset.id);
      if (r) copyText(proofLink(r.id), 'Public proof link copied');
      return;
    }
    if (action === 'view-receipt') {
      ui.lookupResult = null; navigate('receipt-detail', el.dataset.id); return;
    }
    if (action === 'scan-code') {
      ui.verifyCode = el.dataset.code;
      ui.scannedCode = el.dataset.code;
      navigate('verify');
      return;
    }
    if (action === 'clear-scan') { ui.scannedCode = null; ui.verifyCode = ''; render(); return; }
    if (action === 'reject-ask') { ui.modal = { type: 'reject', code: el.dataset.code }; render(); return; }
    if (action === 'export-report') { downloadCsv(); return; }
    if (action === 'toggle-pause') {
      const paused = await s.togglePause();
      toast(paused ? 'Reward issuance paused' : 'Reward issuance resumed', 'success'); return;
    }
    if (action === 'toggle-recycler') {
      const user = s.user(el.dataset.id);
      const wasActive = user && user.active;
      await s.toggleRecycler(el.dataset.id);
      toast((user ? user.name : 'Recycler') + (wasActive ? ' deactivated' : ' activated'), 'success'); return;
    }
    if (action === 'dismiss-flag') { await s.dismissFlag(el.dataset.id); toast('Flag cleared', 'success'); return; }

    if (action === 'accept-request') {
      const ok = await s.acceptRequest(el.dataset.id);
      toast(ok ? 'Pickup accepted — mark it picked up when collected' : 'That job is no longer available', ok ? 'success' : 'error');
      return;
    }
    if (action === 'mark-picked-up') {
      const b = await s.markPickedUp(el.dataset.id);
      if (!b) { toast('Could not generate a batch for that pickup', 'error'); return; }
      ui.modal = { type: 'qr', code: b.code };
      render();
      toast('Batch ' + b.code + ' created', 'success');
      return;
    }
  });

  document.addEventListener('change', async (event) => {
    const el = event.target;
    const change = el.dataset.change;

    if (change === 'persona') {
      await s.setPersona(el.value);
      ui.scannedCode = null;
      ui.lookupResult = null;
      ui.selectedPin = null;
      const role = s.currentUser().role;
      toast('Now viewing as ' + s.currentUser().name, 'info');
      navigate(v.DEFAULT_VIEW[role] || 'home');
      return;
    }

    if (change === 'photo' || change === 'hotspot-photo') {
      const file = el.files && el.files[0];
      if (!file) return;
      try {
        const data = await EL.compressImage(file, 480, 0.62);
        if (change === 'photo') ui.draftPhoto = data; else ui.draftHotspotPhoto = data;
        if (data) {
          const wrap = el.closest('.photo-drop');
          if (wrap) {
            const placeholder = wrap.querySelector(':scope > span');
            if (placeholder) placeholder.style.display = 'none';
            let img = wrap.querySelector('img');
            if (!img) { img = document.createElement('img'); wrap.insertBefore(img, el); }
            img.src = data; img.alt = 'Photo preview';
          }
        }
      } catch (_) { toast('Image could not be prepared', 'error'); }
      return;
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target && (event.target.name === 'verifiedKg' || event.target.name === 'material')) updateRewardPreview();
  });

  document.addEventListener('submit', async (event) => {
    const form = event.target;
    const name = form.dataset.form;
    if (!name) return;
    event.preventDefault();
    const fd = new FormData(form);

    try {
      if (name === 'register') {
        const result = await auth.register({
          name: fd.get('name'), contact: fd.get('contact'),
          password: fd.get('password'), role: fd.get('role')
        });
        if (result.error) { ui.auth.error = result.error; render(); return; }
        ui.auth.error = '';
        toast('Account created — welcome to EcoLoop, ' + result.user.name.split(' ')[0], 'success');
        navigate(v.DEFAULT_VIEW[result.user.role] || 'home');
        return;
      }

      if (name === 'login') {
        const contact = String(fd.get('contact') || '').trim();
        ui.auth.contact = contact;
        const result = await auth.login({ contact, password: fd.get('password') });
        if (result.error) { ui.auth.error = result.error; render(); return; }
        ui.auth.error = '';
        toast('Welcome back, ' + result.user.name.split(' ')[0], 'success');
        navigate(v.DEFAULT_VIEW[result.user.role] || 'home');
        return;
      }

      if (name === 'create-request') {
        const estKg = Number(fd.get('estKg'));
        if (!(estKg > 0)) return toast('Enter an estimated weight above zero', 'error');
        const r = await s.addRequest({
          material: fd.get('material'), estKg,
          area: fd.get('area'), address: fd.get('address'), window: fd.get('window'),
          note: fd.get('note'), photo: ui.draftPhoto
        });
        ui.draftPhoto = null;
        toast('Request ' + r.id + ' sent to nearby collectors', 'success');
        navigate('my-requests');
        return;
      }

      if (name === 'scan-batch') {
        const code = String(fd.get('code') || '').trim().toUpperCase();
        const b = s.batch(code);
        if (!b) return toast('No batch found for ' + code, 'error');
        if (['Picked up', 'Delivered'].indexOf(b.status) < 0) return toast('That batch is already ' + b.status.toLowerCase(), 'error');
        ui.verifyCode = code; ui.scannedCode = code;
        render(); updateRewardPreview();
        toast('Batch ' + code + ' loaded', 'success');
        return;
      }

      if (name === 'verify-batch') {
        const result = await s.verifyBatch({
          code: fd.get('code'), verifiedKg: fd.get('verifiedKg'),
          material: fd.get('material'), grade: fd.get('grade')
        });
        if (result.error) return toast(result.error, 'error');
        ui.scannedCode = null; ui.verifyCode = '';
        toast('Receipt recorded · ' + EL.short(result.receipt.signature, 8, 6), 'success');
        navigate('receipt-detail', result.receipt.id);
        return;
      }

      if (name === 'reject-batch') {
        const ok = await s.rejectBatch({ code: fd.get('code'), reason: fd.get('reason') });
        if (!ok) return toast('Batch could not be rejected', 'error');
        ui.modal = null; ui.scannedCode = null;
        toast('Batch rejected — no rewards issued', 'success');
        navigate('intake');
        return;
      }

      if (name === 'redeem') {
        const result = await s.redeem({ optionId: fd.get('optionId'), points: fd.get('points') });
        if (result.error) return toast(result.error, 'error');
        toast(result.redemption.type + ' redeemed · ref ' + result.redemption.reference, 'success');
        navigate('rewards');
        return;
      }

      if (name === 'lookup-receipt') {
        const query = String(fd.get('query') || '').trim();
        ui.lookupQuery = query;
        const found = s.receipt(query);
        ui.lookupResult = found || false;
        render();
        if (!found) toast('No receipt found for that reference', 'error');
        return;
      }

      if (name === 'fund-pool') {
        const ok = await s.fundPool(fd.get('amount'));
        toast(ok ? 'Reward pool funded (simulated)' : 'Enter a valid funding amount', ok ? 'success' : 'error');
        return;
      }

      if (name === 'save-rates') {
        const rates = {};
        Object.keys(EL.MATERIALS).forEach((k) => { rates[k] = fd.get(k); });
        await s.saveRates(rates);
        toast('Reward rates updated', 'success');
        return;
      }

      if (name === 'add-hotspot') {
        await s.addHotspot({ area: fd.get('area'), description: fd.get('description'), photo: ui.draftHotspotPhoto });
        ui.draftHotspotPhoto = null;
        toast('Hotspot reported — thanks for flagging it', 'success');
        return;
      }

      if (name === 'create-account') {
        const u = await s.addUser({ name: fd.get('name'), contact: fd.get('contact'), role: fd.get('role') });
        ui.modal = null;
        ui.scannedCode = null;
        toast('Wallet created for ' + u.name, 'success');
        navigate(v.DEFAULT_VIEW[u.role] || 'home');
        return;
      }
    } catch (err) {
      toast(err && err.message ? err.message : 'Something went wrong', 'error');
    }
  });

  if (!window.location.hash) window.location.hash = routeHash(ui.view, ui.selectedReceiptId);

  async function boot() {
    s.setSyncHook((type, args) => api.sync(type, args));
    await api.init();
    if (api.isEnabled()) await auth.restoreRemote();
    if (auth.isAuthenticated()) {
      const role = s.currentUser().role;
      const allowed = (v.NAV[role] || []).some((item) => item.id === ui.view) ||
        ['about', 'receipts', 'receipt-detail'].indexOf(ui.view) >= 0;
      if (!allowed) ui.view = v.DEFAULT_VIEW[role] || 'home';
    }
    render();
    updateRewardPreview();
  }

  boot();

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* PWA is optional for the demo */ });
    });
  }
})();
