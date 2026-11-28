/* Small dependency-free smoke test for the Netlify Function handler. */
'use strict';

const assert = require('assert');
const { handler } = require('../netlify/functions/api');

function event(route, method, body, token) {
  return {
    path: '/.netlify/functions/api/' + route,
    httpMethod: method,
    headers: token ? { authorization: 'Bearer ' + token } : {},
    body: body ? JSON.stringify(body) : null,
    isBase64Encoded: false
  };
}

async function call(route, method, body, token) {
  const response = await handler(event(route, method, body, token));
  return { status: response.statusCode, data: JSON.parse(response.body || '{}') };
}

(async () => {
  const health = await call('health', 'GET');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.data.ok, true);

  const login = await call('login', 'POST', {
    contact: 'uduakabasidominic@gmail.com',
    password: 'EcoLoop2026!'
  });
  assert.strictEqual(login.status, 200, JSON.stringify(login.data));
  assert.ok(login.data.token);
  const demoToken = login.data.token;

  const state = await call('state', 'GET', null, demoToken);
  assert.strictEqual(state.status, 200);
  assert.ok(Array.isArray(state.data.state.receipts));

  await call('action', 'POST', { type: 'setPersona', args: ['u-chidi'] }, demoToken);
  const request = await call('action', 'POST', {
    type: 'addRequest',
    args: [{ material: 'PET', estKg: 2.5, area: 'Yaba', address: 'Test', window: 'Now', note: 'Smoke test' }]
  }, demoToken);
  assert.strictEqual(request.status, 200, JSON.stringify(request.data));

  await call('action', 'POST', { type: 'setPersona', args: ['u-ngozi'] }, demoToken);
  const accepted = await call('action', 'POST', { type: 'acceptRequest', args: [request.data.result.id] }, demoToken);
  assert.strictEqual(accepted.status, 200, JSON.stringify(accepted.data));
  const batch = await call('action', 'POST', { type: 'markPickedUp', args: [request.data.result.id] }, demoToken);
  assert.strictEqual(batch.status, 200, JSON.stringify(batch.data));

  await call('action', 'POST', { type: 'setPersona', args: ['u-recycler'] }, demoToken);
  const verified = await call('action', 'POST', {
    type: 'verifyBatch',
    args: [{ code: batch.data.result.code, verifiedKg: 2.4, material: 'PET', grade: 'Clean & sorted' }]
  }, demoToken);
  assert.strictEqual(verified.status, 200, JSON.stringify(verified.data));
  assert.ok(verified.data.result.receipt.id);

  await call('action', 'POST', { type: 'setPersona', args: ['u-chidi'] }, demoToken);
  const redeemed = await call('action', 'POST', {
    type: 'redeem',
    args: [{ optionId: 'airtime', points: 100 }]
  }, demoToken);
  assert.strictEqual(redeemed.status, 200, JSON.stringify(redeemed.data));

  const persona = await call('action', 'POST', { type: 'setPersona', args: ['u-admin'] }, demoToken);
  assert.strictEqual(persona.status, 200, JSON.stringify(persona.data));

  const hotspot = await call('action', 'POST', {
    type: 'addHotspot',
    args: [{ area: 'Yaba', description: 'Backend smoke test' }]
  }, demoToken);
  assert.strictEqual(hotspot.status, 200, JSON.stringify(hotspot.data));

  const email = 'tester-' + Date.now() + '@example.com';
  const registered = await call('register', 'POST', {
    name: 'Backend Tester',
    contact: email,
    password: 'TestPass123!',
    role: 'contributor'
  });
  assert.strictEqual(registered.status, 200, JSON.stringify(registered.data));
  const testerToken = registered.data.token;

  const forbidden = await call('action', 'POST', { type: 'saveRates', args: [{}] }, testerToken);
  assert.strictEqual(forbidden.status, 400);
  assert.match(forbidden.data.error, /role/i);

  const logout = await call('logout', 'POST', null, testerToken);
  assert.strictEqual(logout.status, 200);
  const expired = await call('state', 'GET', null, testerToken);
  assert.strictEqual(expired.status, 401);

  console.log('EcoLoop backend smoke test passed');
})().catch((err) => {
  console.error('EcoLoop backend smoke test failed:', err);
  process.exitCode = 1;
});
