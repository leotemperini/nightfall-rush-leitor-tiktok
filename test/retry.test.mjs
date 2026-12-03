import test from 'node:test';
import assert from 'node:assert/strict';
import { retryDelay, classify, Reconnect } from '../retry.mjs';

test('espera crescente: 5, 10, 20 e depois 60 s', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(retryDelay), [5000, 10000, 20000, 60000, 60000, 60000]);
});

test('erro de live fora do ar ou @ inexistente', () => {
  const off = new Error('x'); off.name = 'UserOfflineError';
  assert.equal(classify(off), 'offline');
  assert.equal(classify(new Error("The requested user isn't online :(")), 'offline');
  assert.equal(classify(new Error('User not found')), 'offline');
  assert.equal(classify(new Error('socket hang up')), 'rede');
});

test('3 erros de live fora do ar seguidos param as tentativas; conectar zera', () => {
  const r = new Reconnect();
  assert.deepEqual(r.fail('offline'), { stop: false, delay: 5000 });
  assert.deepEqual(r.fail('offline'), { stop: false, delay: 10000 });
  assert.equal(r.fail('offline').stop, true);
  r.ok();
  assert.deepEqual(r.fail('rede'), { stop: false, delay: 5000 });
  // queda de rede nunca para de tentar
  for (let i = 0; i < 10; i++) assert.equal(r.fail('rede').stop, false);
});
