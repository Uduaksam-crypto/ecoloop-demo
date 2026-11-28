/* EcoLoop auth: real Netlify backend when available, local demo fallback otherwise. */
(function () {
  'use strict';

  const EL = window.EL;
  const s = EL.store;
  const api = EL.api;
  const ACCOUNTS_KEY = 'ecoloop-auth-v1';
  const SESSION_KEY = 'ecoloop-session-v1';

  /* Pre-registered demo account requested for deployment. Change before any real launch. */
  const DEMO_LOGIN = {
    email: 'uduakabasidominic@gmail.com',
    password: 'EcoLoop2026!',
    name: 'Dominic Uduak'
  };

  let accounts = loadAccounts();
  let sessionUserId = loadSession();
  let remoteUser = null;

  function loadAccounts() {
    try {
      const raw = window.localStorage.getItem(ACCOUNTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) { return []; }
  }

  function loadSession() {
    try { return window.localStorage.getItem(SESSION_KEY) || null; } catch (_) { return null; }
  }

  function persistAccounts() {
    try { window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); } catch (_) { /* quota */ }
  }

  function persistSession() {
    try {
      if (sessionUserId) window.localStorage.setItem(SESSION_KEY, sessionUserId);
      else window.localStorage.removeItem(SESSION_KEY);
    } catch (_) { /* storage unavailable */ }
  }

  function passwordHash(password, contact) {
    /* Synchronous local hash keeps the seeded account and typed logins consistent. */
    return EL.demoHash(String(password) + '|ecoloop-demo|' + String(contact).trim().toLowerCase());
  }

  function ensureSeedAccount() {
    const email = DEMO_LOGIN.email.toLowerCase();
    if (accounts.some((a) => a.contact.toLowerCase() === email)) return;
    let user = s.getState().users.find((u) => u.contact.toLowerCase() === email);
    if (!user) {
      user = s.addUser({ name: DEMO_LOGIN.name, contact: DEMO_LOGIN.email, role: 'contributor' }, { switch: false });
    }
    accounts.unshift({
      id: EL.uid('acc'),
      userId: user.id,
      name: DEMO_LOGIN.name,
      contact: DEMO_LOGIN.email,
      role: 'contributor',
      passwordHash: passwordHash(DEMO_LOGIN.password, DEMO_LOGIN.email),
      createdAt: Date.now(),
      seeded: true
    });
    persistAccounts();
  }

  function hasAccounts() { return !!remoteUser || accounts.length > 0; }

  function isAuthenticated() {
    if (api.isEnabled() && remoteUser) return true;
    return !!sessionUserId && accounts.some((a) => a.userId === sessionUserId) && !!s.user(sessionUserId);
  }

  function isRemote() { return api.isEnabled() && !!remoteUser; }

  function currentAccount() {
    if (remoteUser) {
      return {
        id: 'remote', userId: remoteUser.id, name: remoteUser.name,
        contact: remoteUser.contact, role: remoteUser.role
      };
    }
    return accounts.find((a) => a.userId === sessionUserId) || null;
  }

  function adoptRemote(result) {
    remoteUser = result.user;
    sessionUserId = result.user.id;
    persistSession();
    if (result.state) s.hydrate(result.state);
    return remoteUser;
  }

  async function register(data) {
    if (api.isEnabled()) {
      const result = await api.register(data);
      if (result.error) return result;
      adoptRemote(result);
      return { ok: true, user: result.user };
    }

    const name = String(data.name || '').trim();
    const contact = String(data.contact || '').trim();
    const password = String(data.password || '');
    const role = String(data.role || 'contributor');

    if (name.length < 2) return { error: 'Enter your name (at least 2 characters).' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?[\d\s-]{7,}$/.test(contact)) return { error: 'Enter a valid email address or phone number.' };
    if (password.length < 6) return { error: 'Use a password with at least 6 characters.' };
    if (!EL.ROLES[role]) return { error: 'Choose a valid account role.' };
    if (accounts.some((a) => a.contact.toLowerCase() === contact.toLowerCase())) {
      return { error: 'An account with that email or phone already exists. Log in instead.' };
    }

    const user = s.addUser({ name, contact, role }, { switch: true });
    accounts.unshift({
      id: EL.uid('acc'), userId: user.id, name, contact, role,
      passwordHash: passwordHash(password, contact), createdAt: Date.now()
    });
    persistAccounts();
    sessionUserId = user.id;
    persistSession();
    return { ok: true, user };
  }

  async function login(data) {
    if (api.isEnabled()) {
      const result = await api.login(data);
      if (result.error) return result;
      adoptRemote(result);
      return { ok: true, user: result.user };
    }

    const contact = String(data.contact || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (!contact || !password) return { error: 'Enter your email or phone and password.' };
    const account = accounts.find((a) => a.contact.toLowerCase() === contact);
    if (!account) return { error: 'No registered account found. Register first to create one.' };
    if (!s.user(account.userId)) return { error: 'This account’s demo data is missing. Reset the demo and register again.' };

    const hash = await passwordHash(password, account.contact);
    if (hash !== account.passwordHash) return { error: 'Incorrect password. Try again.' };

    sessionUserId = account.userId;
    persistSession();
    s.setPersona(account.userId);
    return { ok: true, user: s.user(account.userId) };
  }

  async function restoreRemote() {
    if (!api.isEnabled() || !api.hasToken()) return false;
    const result = await api.getState();
    if (result.error) {
      await api.logout();
      remoteUser = null;
      sessionUserId = null;
      persistSession();
      return false;
    }
    adoptRemote(result);
    return true;
  }

  async function logout() {
    if (api.isEnabled()) await api.logout();
    remoteUser = null;
    sessionUserId = null;
    persistSession();
    document.body.classList.remove('nav-open');
    return true;
  }

  async function reset() {
    if (api.isEnabled()) {
      const result = await api.reset();
      remoteUser = null;
      sessionUserId = null;
      persistSession();
      if (result.state) s.hydrate(result.state);
      return true;
    }
    accounts = [];
    sessionUserId = null;
    persistAccounts();
    persistSession();
    s.reset();
    ensureSeedAccount();
    return true;
  }

  ensureSeedAccount();

  window.EL.auth = {
    demoLogin: DEMO_LOGIN,
    hasAccounts, isAuthenticated, isRemote, currentAccount,
    register, login, logout, reset, restoreRemote
  };
})();
