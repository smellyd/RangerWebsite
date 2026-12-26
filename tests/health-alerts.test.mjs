import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../.github/health-alerts/worker.mjs';

test('send once per failure and recovery, preserving state on delivery errors', async () => {
  const messages = [];
  const state = new Map();
  const env = {
    RECIPIENT: 'recipient@example.org', ALERT_KEY: 'example',
    STATE: { get: k => state.get(k), put: (k,v) => state.set(k,v) },
    EMAIL: { send: async message => messages.push(message) }
  };
  const report = (result, key = env.ALERT_KEY) => worker.fetch(new Request('https://example.org/', {
    method: 'POST', headers: { Authorization: 'Bearer ' + key },
    body: JSON.stringify({result, run: '123'})
  }), env);
  assert.equal((await report('failure', 'wrong')).status, 403);
  assert.equal((await report('unknown')).status, 400);
  await report('success');
  assert.equal(messages.length, 0);
  const send = env.EMAIL.send;
  env.EMAIL.send = async () => { throw Error('offline'); };
  await assert.rejects(report('failure'), /offline/);
  env.EMAIL.send = send;
  for (const result of ['failure','failure','success','success']) await report(result);
  assert.deepEqual(messages.map(m => m.subject), [
    '[rangergasco.com] Health check failed', '[rangergasco.com] Recovered'
  ]);
  assert.ok(messages.every(m => m.to === env.RECIPIENT));
});
