/* EcoLoop client API bridge. On Netlify it talks to the real backend;
   on file:// or a plain static server the app keeps using local demo state. */
(function () {
  'use strict';

  const EL = window.EL;
  const BASE = '/.netlify/functions/api';
  const TOKEN_KEY = 'ecoloop-api-token-v1';
  let enabled = false;

  function getToken() {
    try { return window.localStorage.getItem(TOKEN_KEY) || null; } catch (_) { return null; }
  }

  function setToken(token) {
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch (_) { /* storage unavailable */ }
  }

  async function init() {
    const host = window.location.hostname;
    const port = window.location.port;
    const plainLocal = (host === 'localhost' || host === '127.0.0.1') && port !== '8888';
    if (window.location.protocol === 'file:' || plainLocal) {
      enabled = false;
      return false;
    }
    try {
      const res = await fetch(BASE + '/health', { cache: 'no-store' });
      const data = await res.json();
      enabled = !!res.ok && !!data.ok && data.storage === 'netlify-blobs';
    } catch (_) {
      enabled = false;
    }
    return enabled;
  }

  function isEnabled() { return enabled; }
  function hasToken() { return !!getToken(); }

  async function request(route, options) {
    const opts = options || {};
    const token = getToken();
    const headers = { 'content-type': 'application/json' };
    if (token) headers.authorization = 'Bearer ' + token;
    let res;
    try {
      res = await fetch(BASE + '/' + route, {
        method: opts.method || 'GET',
        headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        cache: 'no-store'
      });
    } catch (_) {
      return { error: 'Cannot reach the EcoLoop backend right now.' };
    }
    const data = await res.json().catch(() => ({ error: 'Invalid backend response.' }));
    if (!res.ok) return { error: data.error || 'Backend request failed (' + res.status + ').' };
    return data;
  }

  async function register(data) {
    const result = await request('register', { method: 'POST', body: data });
    if (!result.error && result.token) setToken(result.token);
    return result;
  }

  async function login(data) {
    const result = await request('login', { method: 'POST', body: data });
    if (!result.error && result.token) setToken(result.token);
    return result;
  }

  async function logout() {
    if (getToken()) await request('logout', { method: 'POST' });
    setToken(null);
    return { ok: true };
  }

  async function getState() {
    if (!getToken()) return { error: 'No backend session.' };
    return request('state');
  }

  async function reset() {
    const result = await request('reset', { method: 'POST' });
    setToken(null);
    return result;
  }

  async function sync(type, args) {
    if (!enabled || !getToken()) return { ok: true, offline: true };
    const result = await request('action', { method: 'POST', body: { type, args } });
    if (result.error) {
      console.warn('EcoLoop backend sync failed:', result.error);
      const current = await getState();
      if (current.state) EL.store.hydrate(current.state);
      return result;
    }
    if (result.state) EL.store.hydrate(result.state);
    return result;
  }

  window.EL.api = {
    init, isEnabled, hasToken, getToken, register, login, logout, getState, reset, sync
  };
})();
