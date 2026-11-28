/* EcoLoop demo data + small helpers. No build step, no external dependencies. */
(function () {
  'use strict';

  const MATERIALS = {
    PET:   { label: 'PET plastic', short: 'PET',   icon: '🥤', rate: 120, color: '#2F80ED' },
    HDPE:  { label: 'HDPE plastic', short: 'HDPE', icon: '🧴', rate: 100, color: '#8F6FE8' },
    GLASS: { label: 'Glass',        short: 'Glass', icon: '🫙', rate: 60,  color: '#25A87A' },
    METAL: { label: 'Metal',       short: 'Metal', icon: '🥫', rate: 150, color: '#E06B5A' },
    PAPER: { label: 'Paper',       short: 'Paper', icon: '📦', rate: 50,  color: '#E4A24C' },
    EWASTE:{ label: 'E-waste',     short: 'E-waste', icon: '🔋', rate: 250, color: '#54627A' }
  };

  const ROLES = {
    contributor: { label: 'Contributor', icon: '🏠', blurb: 'Report recyclables and earn rewards.' },
    collector:   { label: 'Collector',   icon: '🛒', blurb: 'Find pickups and get paid for your work.' },
    recycler:    { label: 'Recycler',    icon: '⚖️', blurb: 'Weigh, verify and mint the receipt.' },
    sponsor:     { label: 'Sponsor',     icon: '🌱', blurb: 'Fund rewards and see auditable impact.' },
    admin:       { label: 'Admin',       icon: '🛡️', blurb: 'Manage partners, rates and fraud controls.' }
  };

  const REDEMPTION_OPTIONS = [
    { id: 'airtime', label: 'Airtime', detail: '₦500 MTN credit', points: 500, icon: '📱' },
    { id: 'data', label: 'Data bundle', detail: '1GB, 30 days', points: 800, icon: '🌐' },
    { id: 'voucher', label: 'Partner voucher', detail: '₦1,000 off at a partner store', points: 1000, icon: '🎟️' },
    { id: 'cash', label: 'Mobile money', detail: '₦2,000 cash-out (simulated)', points: 2000, icon: '💸' }
  ];

  const CENTRES = [
    { id: 'c1', name: 'Lagos Recycling Hub', area: 'Lekki Phase 1', x: 68, y: 55, material: 'All materials' },
    { id: 'c2', name: 'Yaba Buy-Back Centre', area: 'Yaba', x: 45, y: 34, material: 'PET, HDPE, metal' },
    { id: 'c3', name: 'Surulere Sorting Depot', area: 'Surulere', x: 30, y: 48, material: 'Paper, glass' },
    { id: 'c4', name: 'Ikeja E-Waste Point', area: 'Ikeja', x: 57, y: 18, material: 'E-waste, metal' }
  ];

  const AREAS = ['Lekki Phase 1', 'Yaba', 'Surulere', 'Ikeja', 'Victoria Island', 'Ikorodu', 'Ajah'];

  const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

  function uid(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 9);
  }

  function randomBase58(len) {
    let out = '';
    const bytes = new Uint8Array(len);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    for (let i = 0; i < len; i++) out += BASE58[bytes[i] % BASE58.length];
    return out;
  }

  /* Deterministic, non-cryptographic hash used for seed data and file:// fallback. */
  function demoHash(input) {
    const str = String(input || '');
    let h1 = 0x811c9dc5, h2 = 0x01000193, h3 = 0x9e3779b9, h4 = 0x85ebca6b;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = Math.imul(h2 + c + i, 2246822519);
      h3 = Math.imul(h3 ^ (c << 5), 3266489917);
      h4 = Math.imul(h4 + c * 7, 668265263);
    }
    const block = (x) => ('00000000' + (x >>> 0).toString(16)).slice(-8);
    let out = '';
    for (let round = 0; round < 2; round++) {
      h1 = Math.imul(h1 ^ (h2 >>> 13), 16777619);
      h2 = Math.imul(h2 ^ (h3 >>> 11), 2246822519);
      h3 = Math.imul(h3 ^ (h4 >>> 7), 3266489917);
      h4 = Math.imul(h4 ^ (h1 >>> 17), 668265263);
      out += block(h1) + block(h2) + block(h3) + block(h4);
    }
    return out.slice(0, 64);
  }

  async function sha256Hex(input) {
    try {
      if (window.crypto && window.crypto.subtle && window.isSecureContext) {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(input)));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) { /* fall through */ }
    return demoHash(input);
  }

  function walletFromSeed(seed) {
    const h = demoHash('ecoloop-wallet:' + seed);
    return 'Eco' + h.slice(0, 32).replace(/0/g, '1').replace(/O/g, 'P');
  }

  function short(value, start, end) {
    const s = String(value || '');
    if (s.length <= (start || 6) + (end || 4) + 3) return s;
    return s.slice(0, start || 6) + '…' + s.slice(-(end || 4));
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function naira(value) {
    return '₦' + Number(value || 0).toLocaleString('en-NG');
  }

  function kg(value) {
    return Number(value || 0).toLocaleString('en-NG', { maximumFractionDigits: 1 }) + ' kg';
  }

  function timeAgo(ts) {
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + 'm ago';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    const days = Math.floor(hrs / 24);
    if (days < 7) return days + 'd ago';
    return new Date(ts).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
  }

  function dateTime(ts) {
    return new Date(ts).toLocaleString('en-NG', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  function statusClass(status) {
    return 'status-' + String(status || '').toLowerCase().replace(/\s+/g, '-');
  }

  function rewardFor(weightKg, material, rates) {
    const rate = (rates && rates[material]) || (MATERIALS[material] && MATERIALS[material].rate) || 0;
    return Math.max(0, Math.round(Number(weightKg || 0) * rate));
  }

  function splitReward(total) {
    const contributor = Math.round(total * 0.7);
    return { contributor, collector: total - contributor };
  }

  function explorerUrl(signature) {
    return 'https://explorer.solana.com/tx/' + encodeURIComponent(signature) + '?cluster=devnet';
  }

  function makeReceiptId() { return uid('rcpt'); }
  function makeBatchCode() {
    return 'ECO-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Math.floor(Math.random() * 90 + 10);
  }

  function seedState() {
    const now = Date.now();
    const users = [
      { id: 'u-chidi', name: 'Chidi Okafor', role: 'contributor', contact: 'chidi@example.com', wallet: walletFromSeed('chidi'), reputation: 94, joinedAt: now - 1000 * 60 * 60 * 24 * 42 },
      { id: 'u-amina', name: 'Amina Bello', role: 'contributor', contact: 'amina@example.com', wallet: walletFromSeed('amina'), reputation: 88, joinedAt: now - 1000 * 60 * 60 * 24 * 30 },
      { id: 'u-tunde', name: 'Tunde Eze', role: 'contributor', contact: 'tunde@example.com', wallet: walletFromSeed('tunde'), reputation: 76, joinedAt: now - 1000 * 60 * 60 * 24 * 21 },
      { id: 'u-ngozi', name: 'Ngozi Adeyemi', role: 'collector', contact: 'ngozi@example.com', wallet: walletFromSeed('ngozi'), reputation: 91, joinedAt: now - 1000 * 60 * 60 * 24 * 38 },
      { id: 'u-musa', name: 'Musa Ibrahim', role: 'collector', contact: 'musa@example.com', wallet: walletFromSeed('musa'), reputation: 82, joinedAt: now - 1000 * 60 * 60 * 24 * 19 },
      { id: 'u-recycler', name: 'Lagos Recycling Hub', role: 'recycler', contact: 'intake@lagosrecycle.ng', wallet: walletFromSeed('recycler'), reputation: 99, joinedAt: now - 1000 * 60 * 60 * 24 * 90, active: true },
      { id: 'u-sponsor', name: 'GreenWave Foods', role: 'sponsor', contact: 'impact@greenwave.ng', wallet: walletFromSeed('sponsor'), reputation: 100, joinedAt: now - 1000 * 60 * 60 * 24 * 60 },
      { id: 'u-admin', name: 'EcoLoop Ops', role: 'admin', contact: 'ops@ecoloop.ng', wallet: walletFromSeed('admin'), reputation: 100, joinedAt: now - 1000 * 60 * 60 * 24 * 120 }
    ];

    const requests = [
      { id: 'req-1001', contributorId: 'u-chidi', material: 'PET', estKg: 4.5, area: 'Lekki Phase 1', address: 'Block 42, Admiralty Way', window: 'Today, 4–6 PM', note: 'Rinsed bottles, sorted from household waste.', photo: null, status: 'Requested', collectorId: null, batchCode: null, createdAt: now - 1000 * 60 * 96 },
      { id: 'req-1002', contributorId: 'u-amina', material: 'HDPE', estKg: 7, area: 'Yaba', address: '14 Herbert Macaulay Way', window: 'Tomorrow, 9–11 AM', note: 'Detergent and water cans.', photo: null, status: 'Requested', collectorId: null, batchCode: null, createdAt: now - 1000 * 60 * 52 },
      { id: 'req-1003', contributorId: 'u-tunde', material: 'PAPER', estKg: 12, area: 'Surulere', address: 'West Idi-Araba, near school', window: 'Today, 2–5 PM', note: 'Newspapers and cartons, dry.', photo: null, status: 'Requested', collectorId: null, batchCode: null, createdAt: now - 1000 * 60 * 27 },
      { id: 'req-1004', contributorId: 'u-chidi', material: 'GLASS', estKg: 3, area: 'Lekki Phase 1', address: 'Block 42, Admiralty Way', window: 'Picked up', note: 'Bottles from the weekend.', photo: null, status: 'Picked up', collectorId: 'u-ngozi', batchCode: 'ECO-4821', createdAt: now - 1000 * 60 * 60 * 5 },
      { id: 'req-1005', contributorId: 'u-amina', material: 'HDPE', estKg: 5, area: 'Yaba', address: '14 Herbert Macaulay Way', window: 'Delivered', note: 'Clean cans.', photo: null, status: 'Delivered', collectorId: 'u-musa', batchCode: 'ECO-9912', createdAt: now - 1000 * 60 * 60 * 9 },
      { id: 'req-1006', contributorId: 'u-tunde', material: 'METAL', estKg: 9, area: 'Surulere', address: 'West Idi-Araba', window: 'Verified', note: 'Aluminium and tin cans.', photo: null, status: 'Verified', collectorId: 'u-ngozi', batchCode: 'ECO-2284', createdAt: now - 1000 * 60 * 60 * 31 },
      { id: 'req-1007', contributorId: 'u-amina', material: 'PET', estKg: 6, area: 'Yaba', address: '14 Herbert Macaulay Way', window: 'Verified', note: 'Soda bottles.', photo: null, status: 'Verified', collectorId: 'u-ngozi', batchCode: 'ECO-7710', createdAt: now - 1000 * 60 * 60 * 55 },
      { id: 'req-1008', contributorId: 'u-chidi', material: 'PET', estKg: 8, area: 'Lekki Phase 1', address: 'Block 42, Admiralty Way', window: 'Verified', note: 'Family bottles collected over two weeks.', photo: null, status: 'Verified', collectorId: 'u-ngozi', batchCode: 'ECO-3320', createdAt: now - 1000 * 60 * 60 * 76 }
    ];

    const batches = [
      { id: 'bat-4821', code: 'ECO-4821', requestId: 'req-1004', collectorId: 'u-ngozi', recyclerId: 'u-recycler', status: 'Picked up', createdAt: now - 1000 * 60 * 60 * 4 },
      { id: 'bat-9912', code: 'ECO-9912', requestId: 'req-1005', collectorId: 'u-musa', recyclerId: 'u-recycler', status: 'Delivered', createdAt: now - 1000 * 60 * 60 * 8 },
      { id: 'bat-2284', code: 'ECO-2284', requestId: 'req-1006', collectorId: 'u-ngozi', recyclerId: 'u-recycler', status: 'Verified', verifiedKg: 8.6, material: 'METAL', grade: 'Clean & sorted', createdAt: now - 1000 * 60 * 60 * 30 },
      { id: 'bat-7710', code: 'ECO-7710', requestId: 'req-1007', collectorId: 'u-ngozi', recyclerId: 'u-recycler', status: 'Verified', verifiedKg: 6.2, material: 'PET', grade: 'Clean & sorted', createdAt: now - 1000 * 60 * 60 * 54 },
      { id: 'bat-3320', code: 'ECO-3320', requestId: 'req-1008', collectorId: 'u-ngozi', recyclerId: 'u-recycler', status: 'Verified', verifiedKg: 8.5, material: 'PET', grade: 'Clean & sorted', createdAt: now - 1000 * 60 * 60 * 75 }
    ];

    const rates = {};
    Object.keys(MATERIALS).forEach((k) => { rates[k] = MATERIALS[k].rate; });

    const mkReceipt = (id, batch, req, weight, when, sigSeed) => {
      const total = rewardFor(weight, req.material, rates);
      const split = splitReward(total);
      return {
        id,
        batchId: batch.id,
        batchCode: batch.code,
        material: req.material,
        weightGrams: Math.round(weight * 1000),
        grade: batch.grade || 'Clean & sorted',
        recyclerId: 'u-recycler',
        contributorId: req.contributorId,
        collectorId: req.collectorId,
        evidenceHash: 'sha256:' + demoHash('evidence:' + batch.code + ':' + weight),
        signature: randomBase58(88),
        simulated: true,
        timestamp: when,
        totalPoints: total,
        contributorPoints: split.contributor,
        collectorPoints: split.collector
      };
    };

    const receipts = [
      mkReceipt('rcpt-2284', batches[2], requests[5], 8.6, now - 1000 * 60 * 60 * 30, '2284'),
      mkReceipt('rcpt-7710', batches[3], requests[6], 6.2, now - 1000 * 60 * 60 * 54, '7710'),
      mkReceipt('rcpt-3320', batches[4], requests[7], 8.5, now - 1000 * 60 * 60 * 75, '3320')
    ];

    const redemptions = [
      { id: 'red-1001', userId: 'u-chidi', points: 500, type: 'Airtime', reference: 'ECO-AIR-44018', createdAt: now - 1000 * 60 * 60 * 24 * 3, status: 'Complete' }
    ];

    const hotspots = [
      { id: 'hot-1', area: 'Ikorodu', x: 84, y: 67, description: 'Dump site behind the market — bottles and cans accumulating.', votes: 12, createdAt: now - 1000 * 60 * 60 * 20, photo: null },
      { id: 'hot-2', area: 'Ajah', x: 76, y: 82, description: 'Blocked drain with plastic waste near the bridge.', votes: 8, createdAt: now - 1000 * 60 * 60 * 11, photo: null }
    ];

    return {
      version: 1,
      currentUserId: 'u-chidi',
      users,
      requests,
      batches,
      receipts,
      redemptions,
      hotspots,
      pool: { balance: 125000, sponsoredBy: 'GreenWave Foods', rates, paused: false },
      flags: [
        { id: 'flag-1', batchCode: 'ECO-2284', reason: 'Verified weight is 4% below estimate — within tolerance, auto-cleared.', status: 'Review', createdAt: now - 1000 * 60 * 60 * 29 }
      ],
      activity: [
        { id: uid('act'), text: 'GreenWave Foods funded 50,000 EcoPoints', type: 'pool', createdAt: now - 1000 * 60 * 60 * 6 },
        { id: uid('act'), text: 'Receipt ECO-7710 confirmed on Solana devnet', type: 'receipt', createdAt: now - 1000 * 60 * 60 * 54 },
        { id: uid('act'), text: 'Ngozi Adeyemi picked up a batch in Lekki Phase 1', type: 'pickup', createdAt: now - 1000 * 60 * 60 * 4 }
      ]
    };
  }

  function compressImage(file, maxSize, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) return resolve(null);
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(null);
        img.onload = () => {
          try {
            const scale = Math.min(1, (maxSize || 480) / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', quality || 0.62));
          } catch (_) { resolve(null); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* A QR-style image generated locally. Visual only — the demo also accepts the plain batch code. */
  function qrSvg(code) {
    const hash = demoHash('qr:' + code);
    const size = 25;
    let cells = '';
    const isFinder = (x, y) => {
      const inBox = (ox, oy) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
      return inBox(0, 0) || inBox(size - 7, 0) || inBox(0, size - 7);
    };
    const finderOn = (x, y) => {
      const ox = x < 7 ? 0 : (x >= size - 7 ? size - 7 : 0);
      const oy = y < 7 ? 0 : (y >= size - 7 ? size - 7 : 0);
      if (!(x >= ox && x < ox + 7 && y >= oy && y < oy + 7)) return false;
      const lx = x - ox, ly = y - oy;
      if (lx === 0 || lx === 6 || ly === 0 || ly === 6) return true;
      return lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
    };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const bit = isFinder(x, y) ? finderOn(x, y) : (hash.charCodeAt((y * size + x) % hash.length) + x + y) % 3 === 0;
        if (bit) cells += '<rect x="' + (x * 8 + 8) + '" y="' + (y * 8 + 8) + '" width="8" height="8"/>';
      }
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 216" shape-rendering="crispEdges">' +
      '<rect width="216" height="216" fill="#fff"/><g fill="#0B3B2E">' + cells + '</g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  window.EL = {
    MATERIALS, ROLES, REDEMPTION_OPTIONS, CENTRES, AREAS,
    uid, randomBase58, demoHash, sha256Hex, walletFromSeed, short, esc, naira, kg,
    timeAgo, dateTime, statusClass, rewardFor, splitReward, explorerUrl, makeReceiptId,
    makeBatchCode, seedState, compressImage, qrSvg
  };
})();
