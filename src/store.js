/* EcoLoop demo store: local state survives reloads and optionally syncs to the backend. */
(function () {
  'use strict';

  const EL = window.EL;
  const KEY = 'ecoloop-demo-v1';
  let state = load();
  const listeners = [];
  let syncHook = null;
  let hydrating = false;

  function setSyncHook(fn) { syncHook = typeof fn === 'function' ? fn : null; }

  function sync(type, args) {
    if (!syncHook || hydrating) return null;
    try { return syncHook(type, args || []); } catch (_) { return null; }
  }

  async function remoteResult(type, args, fallback) {
    const remote = await sync(type, args);
    return remote && remote.result !== undefined ? remote.result : fallback;
  }

  function hydrate(next) {
    if (!next || !Array.isArray(next.users) || !next.pool) return false;
    hydrating = true;
    state = clone(next);
    emit();
    hydrating = false;
    return true;
  }

  function clone(value) {
    return typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.users)) return parsed;
      }
    } catch (_) { /* ignore corrupt storage */ }
    return EL.seedState();
  }

  function persist() {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* quota */ }
  }

  function emit() {
    persist();
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; }
  function getState() { return state; }
  function currentUser() { return state.users.find((u) => u.id === state.currentUserId) || state.users[0]; }
  function user(id) { return state.users.find((u) => u.id === id) || null; }
  function userName(id) { const u = user(id); return u ? u.name : 'Unknown user'; }
  function request(id) { return state.requests.find((r) => r.id === id) || null; }
  function batch(codeOrId) { return state.batches.find((b) => b.code === codeOrId || b.id === codeOrId) || null; }
  function receipt(idOrCodeOrSig) {
    return state.receipts.find((r) => r.id === idOrCodeOrSig || r.batchCode === idOrCodeOrSig || r.signature === idOrCodeOrSig) || null;
  }

  function addActivity(text, type) {
    state.activity.unshift({ id: EL.uid('act'), text, type: type || 'info', createdAt: Date.now() });
    state.activity = state.activity.slice(0, 40);
  }

  function pointsFor(userId) {
    if (!userId) return 0;
    const earned = state.receipts.reduce((sum, r) => {
      if (r.contributorId === userId) sum += r.contributorPoints || 0;
      if (r.collectorId === userId) sum += r.collectorPoints || 0;
      return sum;
    }, 0);
    const spent = state.redemptions.filter((x) => x.userId === userId).reduce((s, x) => s + x.points, 0);
    return earned - spent;
  }

  function stats() {
    const kg = state.receipts.reduce((s, r) => s + (r.weightGrams || 0) / 1000, 0);
    const issued = state.receipts.reduce((s, r) => s + (r.totalPoints || 0), 0);
    const byMaterial = {};
    Object.keys(EL.MATERIALS).forEach((k) => { byMaterial[k] = 0; });
    state.receipts.forEach((r) => { byMaterial[r.material] = (byMaterial[r.material] || 0) + (r.weightGrams || 0) / 1000; });
    return {
      kg,
      receipts: state.receipts.length,
      issued,
      contributors: new Set(state.receipts.map((r) => r.contributorId)).size,
      collectors: new Set(state.receipts.map((r) => r.collectorId)).size,
      byMaterial,
      poolBalance: state.pool.balance
    };
  }

  function userStats(userId, asRole) {
    const role = asRole || (user(userId) && user(userId).role) || 'contributor';
    const key = role === 'collector' ? 'collectorId' : 'contributorId';
    const mine = state.receipts.filter((r) => r[key] === userId);
    return {
      kg: mine.reduce((s, r) => s + (r.weightGrams || 0) / 1000, 0),
      receipts: mine.length,
      earned: mine.reduce((s, r) => s + ((role === 'collector' ? r.collectorPoints : r.contributorPoints) || 0), 0)
    };
  }

  async function setPersona(id) {
    if (!user(id)) return false;
    state.currentUserId = id;
    emit();
    await sync('setPersona', [id]);
    return true;
  }

  async function addUser(data, options) {
    const requestedRole = String(data.role || 'contributor');
    const u = {
      id: EL.uid('u'),
      name: String(data.name || 'New member').trim(),
      role: EL.ROLES[requestedRole] ? requestedRole : 'contributor',
      contact: String(data.contact || '').trim() || 'demo@ecoloop.ng',
      wallet: EL.walletFromSeed(String(data.contact || data.name || Date.now())),
      reputation: 70,
      joinedAt: Date.now()
    };
    state.users.push(u);
    if (!options || options.switch !== false) state.currentUserId = u.id;
    addActivity(u.name + ' joined EcoLoop as a ' + EL.ROLES[u.role].label.toLowerCase(), 'user');
    emit();
    return remoteResult('addUser', [data, options || { switch: true }], u);
  }

  async function addRequest(data) {
    const r = {
      id: EL.uid('req'),
      contributorId: currentUser().id,
      material: data.material,
      estKg: Number(data.estKg) || 0,
      area: data.area,
      address: String(data.address || '').trim() || data.area,
      window: String(data.window || 'Flexible'),
      note: String(data.note || '').trim(),
      photo: data.photo || null,
      status: 'Requested',
      collectorId: null,
      batchCode: null,
      createdAt: Date.now()
    };
    state.requests.unshift(r);
    addActivity('Pickup requested: ' + r.estKg + ' kg of ' + EL.MATERIALS[r.material].label + ' in ' + r.area, 'request');
    emit();
    return remoteResult('addRequest', [data], r);
  }

  async function acceptRequest(id) {
    const r = request(id);
    if (!r || r.status !== 'Requested') return false;
    r.status = 'Accepted';
    r.collectorId = currentUser().id;
    addActivity(userName(currentUser().id) + ' accepted a pickup in ' + r.area, 'pickup');
    emit();
    return remoteResult('acceptRequest', [id], true);
  }

  async function markPickedUp(id) {
    const r = request(id);
    if (!r || r.status !== 'Accepted' || r.collectorId !== currentUser().id) return null;
    const code = EL.makeBatchCode();
    r.status = 'Picked up';
    r.batchCode = code;
    const b = {
      id: EL.uid('bat'), code, requestId: r.id, collectorId: r.collectorId,
      recyclerId: state.users.find((u) => u.role === 'recycler' && u.active)?.id || 'u-recycler',
      status: 'Picked up', createdAt: Date.now()
    };
    state.batches.unshift(b);
    addActivity('Batch ' + code + ' generated for ' + r.area, 'pickup');
    emit();
    return remoteResult('markPickedUp', [id], b);
  }

  async function verifyBatch(data) {
    const b = batch(String(data.code || '').trim().toUpperCase());
    const recycler = currentUser();
    if (!b) return { error: 'No batch found with that code.' };
    if (recycler.role !== 'recycler') return { error: 'Switch to a recycler account to verify.' };
    if (b.status !== 'Picked up' && b.status !== 'Delivered') return { error: 'This batch has already been ' + b.status.toLowerCase() + '.' };
    const r = request(b.requestId);
    if (!r) return { error: 'The linked pickup request is missing.' };
    const weight = Number(data.verifiedKg);
    if (!(weight > 0) || weight > 5000) return { error: 'Enter a verified weight between 0 and 5,000 kg.' };
    const material = data.material || r.material;
    if (!EL.MATERIALS[material]) return { error: 'Choose a valid material.' };

    const paused = state.pool.paused;
    const total = paused ? 0 : EL.rewardFor(weight, material, state.pool.rates);
    const split = EL.splitReward(total);
    const evidence = JSON.stringify({
      batch: b.code, material, weightGrams: Math.round(weight * 1000), grade: data.grade,
      recycler: recycler.id, contributor: r.contributorId, collector: b.collectorId,
      photoHash: r.photo ? EL.demoHash(r.photo.slice(0, 2000)) : null
    });
    const hash = await EL.sha256Hex(evidence);

    const receipt = {
      id: EL.makeReceiptId(),
      batchId: b.id,
      batchCode: b.code,
      material,
      weightGrams: Math.round(weight * 1000),
      grade: data.grade || 'Sorted',
      recyclerId: recycler.id,
      contributorId: r.contributorId,
      collectorId: b.collectorId,
      evidenceHash: 'sha256:' + hash,
      signature: EL.randomBase58(88),
      simulated: true,
      timestamp: Date.now(),
      totalPoints: total,
      contributorPoints: split.contributor,
      collectorPoints: split.collector,
      paused
    };

    b.status = 'Verified';
    b.verifiedKg = weight;
    b.material = material;
    b.grade = receipt.grade;
    r.status = 'Verified';
    r.verifiedKg = weight;
    r.material = material;
    state.receipts.unshift(receipt);
    state.pool.balance = Math.max(0, state.pool.balance - total);
    addActivity('Receipt ' + b.code + ' recorded' + (paused ? ' (rewards paused)' : ' · ' + total + ' EcoPoints issued'), 'receipt');
    emit();
    return remoteResult('verifyBatch', [data], { receipt });
  }

  async function rejectBatch(data) {
    const b = batch(String(data.code || '').trim().toUpperCase());
    if (!b || (b.status !== 'Picked up' && b.status !== 'Delivered')) return false;
    b.status = 'Rejected';
    b.rejectReason = String(data.reason || 'No reason given');
    const r = request(b.requestId);
    if (r) r.status = 'Rejected';
    addActivity('Batch ' + b.code + ' rejected: ' + b.rejectReason, 'alert');
    emit();
    return remoteResult('rejectBatch', [data], true);
  }

  async function redeem(data) {
    const option = EL.REDEMPTION_OPTIONS.find((o) => o.id === data.optionId);
    if (!option) return { error: 'Choose a redemption option.' };
    const points = Number(data.points || option.points);
    if (points < 100) return { error: 'Minimum redemption is 100 EcoPoints.' };
    if (pointsFor(currentUser().id) < points) return { error: 'Not enough EcoPoints yet. Verify more recycling first.' };
    const redemption = {
      id: EL.uid('red'), userId: currentUser().id, points, type: option.label,
      reference: 'ECO-' + option.id.slice(0, 3).toUpperCase() + '-' + Math.floor(10000 + Math.random() * 89999),
      createdAt: Date.now(), status: 'Complete'
    };
    state.redemptions.unshift(redemption);
    addActivity(currentUser().name + ' redeemed ' + points + ' EcoPoints for ' + option.label.toLowerCase(), 'redeem');
    emit();
    return remoteResult('redeem', [data], { redemption });
  }

  async function fundPool(amount) {
    const value = Number(amount);
    if (!(value > 0) || value > 10000000) return false;
    state.pool.balance += value;
    state.pool.sponsoredBy = currentUser().name;
    addActivity(currentUser().name + ' funded ' + value.toLocaleString('en-NG') + ' EcoPoints', 'pool');
    emit();
    return remoteResult('fundPool', [amount], true);
  }

  async function saveRates(rates) {
    Object.keys(EL.MATERIALS).forEach((k) => {
      const v = Number(rates[k]);
      if (Number.isFinite(v) && v >= 0) state.pool.rates[k] = v;
    });
    addActivity('Reward rates updated by admin', 'admin');
    emit();
    await sync('saveRates', [rates]);
  }

  async function togglePause() {
    state.pool.paused = !state.pool.paused;
    addActivity('Reward issuance ' + (state.pool.paused ? 'paused' : 'resumed') + ' by admin', 'admin');
    emit();
    return remoteResult('togglePause', [], state.pool.paused);
  }

  async function toggleRecycler(id) {
    const u = user(id);
    if (!u || u.role !== 'recycler') return;
    u.active = !u.active;
    addActivity(u.name + (u.active ? ' activated' : ' deactivated'), 'admin');
    emit();
    await sync('toggleRecycler', [id]);
  }

  async function addHotspot(data) {
    const h = {
      id: EL.uid('hot'),
      area: data.area,
      x: 20 + Math.round(Math.random() * 65),
      y: 20 + Math.round(Math.random() * 65),
      description: String(data.description || '').trim() || 'Reported waste hotspot',
      votes: 1,
      createdAt: Date.now(),
      photo: data.photo || null
    };
    state.hotspots.unshift(h);
    addActivity('Hotspot reported in ' + h.area, 'request');
    emit();
    return remoteResult('addHotspot', [data], h);
  }

  async function upvoteHotspot(id) {
    const h = state.hotspots.find((x) => x.id === id);
    if (!h) return;
    h.votes += 1;
    emit();
    await sync('upvoteHotspot', [id]);
  }

  async function dismissFlag(id) {
    const f = state.flags.find((x) => x.id === id);
    if (f) { f.status = 'Cleared'; emit(); await sync('dismissFlag', [id]); }
  }

  function computedFlags() {
    const out = clone(state.flags);
    state.receipts.forEach((r) => {
      const b = batch(r.batchId);
      const req = b ? request(b.requestId) : null;
      const est = req && req.estKg;
      if (est && r.weightGrams / 1000 > est * 1.8) {
        out.unshift({ id: 'auto-' + r.id, batchCode: r.batchCode, reason: 'Verified weight is more than 80% above estimate.', status: 'Open' });
      }
    });
    return out;
  }

  function exportRows() {
    return state.receipts.map((r) => ({
      Batch: r.batchCode,
      Material: EL.MATERIALS[r.material].label,
      WeightKg: (r.weightGrams / 1000).toFixed(2),
      Contributor: userName(r.contributorId),
      Collector: userName(r.collectorId),
      Recycler: userName(r.recyclerId),
      Timestamp: EL.dateTime(r.timestamp),
      Points: r.totalPoints,
      EvidenceHash: r.evidenceHash,
      Signature: r.signature,
      Network: 'Solana devnet (simulated)'
    }));
  }

  async function reset() {
    state = EL.seedState();
    emit();
    await sync('reset', []);
  }

  window.EL.store = {
    subscribe, getState, hydrate, setSyncHook, currentUser, user, userName, request, batch, receipt,
    pointsFor, stats, userStats, setPersona, addUser, addRequest, acceptRequest,
    markPickedUp, verifyBatch, rejectBatch, redeem, fundPool, saveRates, togglePause,
    toggleRecycler, addHotspot, upvoteHotspot, dismissFlag, computedFlags, exportRows, reset
  };
})();
