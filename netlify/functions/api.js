/* EcoLoop backend API — Netlify Function + Netlify Blobs.
   Server-authoritative: the browser sends an action, the server replays it
   against the shared database and returns the canonical state. */
'use strict';

let blobs = null;
try { blobs = require('@netlify/blobs'); } catch (_) { /* local fallback */ }

const runtime = require('../lib/ecoloop-runtime.generated');
const vm = require('vm');
const nodeCrypto = require('crypto');

const BLOB_STORE = 'ecoloop-data';
const DB_KEY = 'database-v1';
const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;
const MAX_BODY = 1024 * 1024;

const DEMO_LOGIN = {
  email: 'uduakabasidominic@gmail.com',
  password: 'EcoLoop2026!',
  name: 'Dominic Uduak'
};

const ANY = '*';
const ACTION_ROLES = {
  setPersona: ANY,
  addUser: ['admin'],
  addRequest: ['contributor'],
  acceptRequest: ['collector'],
  markPickedUp: ['collector'],
  verifyBatch: ['recycler'],
  rejectBatch: ['recycler'],
  redeem: ['contributor', 'collector'],
  fundPool: ['sponsor', 'admin'],
  saveRates: ['admin'],
  togglePause: ['admin'],
  toggleRecycler: ['admin'],
  addHotspot: ANY,
  upvoteHotspot: ANY,
  dismissFlag: ['admin']
};

let memoryDb = null;

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type, authorization',
      'access-control-allow-methods': 'GET, POST, OPTIONS'
    },
    body: JSON.stringify(body)
  };
}

function blobStore() {
  if (blobs) {
    try { return blobs.getStore(BLOB_STORE); } catch (_) { /* fall through */ }
  }
  return {
    get: async () => memoryDb,
    setJSON: async (_key, value) => { memoryDb = value; }
  };
}

async function loadDb() {
  try {
    const data = await blobStore().get(DB_KEY, { type: 'json', consistency: 'strong' });
    if (data && data.version === 1 && data.state && Array.isArray(data.accounts)) return data;
  } catch (_) {
    if (memoryDb) return memoryDb;
  }
  const fresh = await createSeedDb();
  await saveDb(fresh);
  return fresh;
}

async function saveDb(db) {
  try {
    await blobStore().setJSON(DB_KEY, db);
  } catch (_) {
    memoryDb = db;
  }
}

/* Build a fresh browser-like runtime from the generated browser source. */
function makeRuntime(seedState) {
  const memory = {};
  const storage = {
    getItem: (key) => (Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null),
    setItem: (key, value) => { memory[key] = String(value); },
    removeItem: (key) => { delete memory[key]; }
  };
  if (seedState) storage.setItem('ecoloop-demo-v1', JSON.stringify(seedState));

  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, DataView,
    Math, Date, JSON, Intl, Promise, Object, Array, String, Number,
    Boolean, Error, RegExp, Set, Map, Symbol, BigInt,
    encodeURIComponent, decodeURIComponent, structuredClone
  };
  sandbox.window = sandbox;
  sandbox.window.isSecureContext = true;
  sandbox.window.localStorage = storage;
  sandbox.window.crypto = {
    getRandomValues: (arr) => nodeCrypto.randomFillSync(arr),
    subtle: nodeCrypto.webcrypto.subtle
  };

  vm.createContext(sandbox);
  vm.runInContext(runtime.data, sandbox, { filename: 'data.js' });
  vm.runInContext(runtime.store, sandbox, { filename: 'store.js' });
  return { EL: sandbox.window.EL, storage };
}

function hashPassword(password, contact, salt) {
  return nodeCrypto.scryptSync(
    String(password) + '|ecoloop-demo|' + String(contact).trim().toLowerCase(),
    String(salt),
    32
  ).toString('hex');
}

async function createSeedDb() {
  const { EL } = makeRuntime();
  const user = await EL.store.addUser({
    name: DEMO_LOGIN.name,
    contact: DEMO_LOGIN.email,
    role: 'contributor'
  }, { switch: true });
  const salt = nodeCrypto.randomBytes(16).toString('hex');
  return {
    version: 1,
    state: EL.store.getState(),
    accounts: [{
      id: EL.uid('acc'),
      userId: user.id,
      name: DEMO_LOGIN.name,
      contact: DEMO_LOGIN.email,
      role: 'contributor',
      salt,
      passwordHash: hashPassword(DEMO_LOGIN.password, DEMO_LOGIN.email, salt),
      createdAt: Date.now(),
      seeded: true,
      demoController: true
    }],
    sessions: {}
  };
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && nodeCrypto.timingSafeEqual(left, right);
}

function validContact(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?[\d\s-]{7,}$/.test(String(value || '').trim());
}

function createSession(db, userId) {
  const token = nodeCrypto.randomBytes(24).toString('hex');
  const now = Date.now();
  db.sessions[token] = { userId, createdAt: now, expiresAt: now + SESSION_TTL };
  Object.keys(db.sessions).forEach((t) => {
    if (db.sessions[t].expiresAt < now) delete db.sessions[t];
  });
  return token;
}

function sessionAccount(db, token) {
  if (!token) return null;
  const session = db.sessions[token];
  if (!session || session.expiresAt < Date.now()) return null;
  return db.accounts.find((a) => a.userId === session.userId) || null;
}

function sessionUser(db, token) {
  const account = sessionAccount(db, token);
  if (!account) return null;
  return db.state.users.find((u) => u.id === account.userId) || null;
}

function tokenFrom(event) {
  const header = (event.headers && (event.headers.authorization || event.headers.Authorization)) || '';
  return /^Bearer\s+(.+)$/i.exec(String(header))?.[1] || null;
}

async function readBody(event) {
  if (!event.body) return {};
  if (String(event.body).length > MAX_BODY) return { __tooLarge: true };
  let raw = event.body;
  if (event.isBase64Encoded) raw = Buffer.from(raw, 'base64').toString('utf8');
  try { return JSON.parse(raw); } catch (_) { return {}; }
}

function roleAllowed(type, role) {
  const allowed = ACTION_ROLES[type];
  return allowed === ANY || (Array.isArray(allowed) && allowed.includes(role));
}

async function prepareActor(db, account, type, args) {
  if (type === 'setPersona') {
    const target = String(Array.isArray(args) ? args[0] : '');
    if (!db.state.users.some((u) => u.id === target)) return { error: 'That demo persona is unavailable.' };
    if (!account.demoController && target !== account.userId) return { error: 'You can only view your own account.' };
    db.state.currentUserId = target;
    return { result: true };
  }

  /* Regular accounts always act as themselves; the seeded demo account may
     switch personas so the full role workflow can be demonstrated. */
  if (!account.demoController) db.state.currentUserId = account.userId;
  let actor = db.state.users.find((u) => u.id === db.state.currentUserId);
  if (!actor) {
    db.state.currentUserId = account.userId;
    actor = db.state.users.find((u) => u.id === account.userId);
  }
  if (!actor) return { error: 'This account’s demo user is missing. Reset the demo and register again.' };
  if (!roleAllowed(type, actor.role)) return { error: 'Your current role cannot perform that action.' };
  return {};
}

async function runAction(db, type, args, account) {
  if (!ACTION_ROLES[type]) return { error: 'Unknown action: ' + type };
  const actorCheck = await prepareActor(db, account, type, args);
  if (actorCheck.error) return actorCheck;
  if (type === 'setPersona') return { result: true };

  const { EL } = makeRuntime(db.state);
  const fn = EL.store[type];
  if (typeof fn !== 'function') return { error: 'Action is unavailable: ' + type };
  const result = await fn.apply(EL.store, Array.isArray(args) ? args : []);
  db.state = EL.store.getState();
  if (result && result.error) return { error: result.error };
  return { result: result === undefined ? true : result };
}

exports.handler = async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return json(204, {});

  const route = (event.path || '').split('?')[0].split('/').filter(Boolean).pop() || 'health';
  const method = event.httpMethod || 'GET';
  const body = await readBody(event);

  try {
    if (route === 'health' && method === 'GET') {
      return json(200, { ok: true, service: 'EcoLoop API', time: Date.now(), storage: 'netlify-blobs' });
    }
    if (body.__tooLarge) return json(413, { error: 'Request is too large. Try a smaller photo or note.' });

    const db = await loadDb();

    if (route === 'register' && method === 'POST') {
      const name = String(body.name || '').trim();
      const contact = String(body.contact || '').trim();
      const password = String(body.password || '');
      const role = String(body.role || 'contributor');
      const { EL } = makeRuntime(db.state);
      if (name.length < 2) return json(400, { error: 'Enter your name (at least 2 characters).' });
      if (!validContact(contact)) return json(400, { error: 'Enter a valid email address or phone number.' });
      if (password.length < 6) return json(400, { error: 'Use a password with at least 6 characters.' });
      if (!EL.ROLES[role]) return json(400, { error: 'Choose a valid account role.' });
      if (db.accounts.some((a) => a.contact.toLowerCase() === contact.toLowerCase())) {
        return json(409, { error: 'An account with that email or phone already exists. Log in instead.' });
      }

      const user = await EL.store.addUser({ name, contact, role }, { switch: true });
      db.state = EL.store.getState();
      const salt = nodeCrypto.randomBytes(16).toString('hex');
      db.accounts.unshift({
        id: EL.uid('acc'), userId: user.id, name, contact, role,
        salt, passwordHash: hashPassword(password, contact, salt),
        createdAt: Date.now()
      });
      const token = createSession(db, user.id);
      await saveDb(db);
      return json(200, { token, user, state: db.state });
    }

    if (route === 'login' && method === 'POST') {
      const contact = String(body.contact || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!contact || !password) return json(400, { error: 'Enter your email or phone and password.' });
      const account = db.accounts.find((a) => a.contact.toLowerCase() === contact);
      if (!account) return json(404, { error: 'No registered account found. Register first to create one.' });
      if (!safeEqual(hashPassword(password, account.contact, account.salt || ''), account.passwordHash)) {
        return json(401, { error: 'Incorrect password. Try again.' });
      }
      const user = db.state.users.find((u) => u.id === account.userId);
      if (!user) return json(500, { error: 'This account’s demo data is missing. Reset the demo and register again.' });

      db.state.currentUserId = user.id;
      const token = createSession(db, user.id);
      await saveDb(db);
      return json(200, { token, user, state: db.state });
    }

    const token = tokenFrom(event);
    const user = sessionUser(db, token);
    const account = sessionAccount(db, token);

    if (route === 'state' && method === 'GET') {
      if (!user || !account) return json(401, { error: 'Session expired. Log in again.' });
      if (!account.demoController) db.state.currentUserId = user.id;
      return json(200, { user, state: db.state });
    }

    if (route === 'logout' && method === 'POST') {
      if (token) delete db.sessions[token];
      await saveDb(db);
      return json(200, { ok: true });
    }

    if (route === 'reset' && method === 'POST') {
      if (!user || !account) return json(401, { error: 'Log in before resetting the demo.' });
      const effective = db.state.users.find((u) => u.id === db.state.currentUserId) || user;
      if (!account.demoController && effective.role !== 'admin') {
        return json(403, { error: 'Only the demo account or an admin can reset shared data.' });
      }
      const fresh = await createSeedDb();
      db.state = fresh.state;
      db.accounts = fresh.accounts;
      db.sessions = {};
      await saveDb(db);
      return json(200, { ok: true, state: fresh.state });
    }

    if (route === 'action' && method === 'POST') {
      if (!user || !account) return json(401, { error: 'Session expired. Log in again.' });
      const outcome = await runAction(db, String(body.type || ''), body.args, account);
      if (outcome.error) return json(400, { error: outcome.error });
      await saveDb(db);
      return json(200, { state: db.state, result: outcome.result });
    }

    return json(404, { error: 'Unknown endpoint: ' + route });
  } catch (err) {
    console.error('EcoLoop API error:', err);
    return json(500, { error: err && err.message ? err.message : 'Backend error' });
  }
};
