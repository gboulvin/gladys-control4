import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createControl4Client, Control4Error } from '../src/control4.js';
import { CONFIG } from './helpers.js';

function fakeIo({ expireOnce = false } = {}) {
  const calls = { cloud: [], director: [] };
  let expired = expireOnce;
  const cloud = async (path) => {
    calls.cloud.push(path);
    if (path === '/authentication/v1/rest') return { authToken: { token: 'acct' } };
    if (path === '/account/v3/rest/accounts') return { account: { controllerCommonName: 'c4_x' } };
    return { authToken: { token: `dir${calls.cloud.length}` } };
  };
  const director = async (host, token, path, options = {}) => {
    calls.director.push({ host, token, path, options });
    if (expired) {
      expired = false;
      throw new Control4Error('expired', 401);
    }
    if (path === '/api/v1/categories/lights') {
      return [
        { id: 12, name: 'Salon', capabilities: { dimmer: true } },
        { id: 13, name: 'Couloir', capabilities: { dimmer: false } },
      ];
    }
    if (path.startsWith('/api/v1/items/variables')) {
      return [
        { id: 12, varName: 'LIGHT_STATE', value: 1 },
        { id: 12, varName: 'LIGHT_LEVEL', value: 40 },
        { id: 13, varName: 'LIGHT_STATE', value: 0 },
      ];
    }
    return null;
  };
  return { calls, io: { cloud, director } };
}

test('getLights logs in once, then reads the lights locally', async () => {
  const { calls, io } = fakeIo();
  const client = createControl4Client(CONFIG, io);
  const lights = await client.getLights();
  assert.deepEqual(lights, [
    { id: '12', name: 'Salon', dimmer: true, on: true, level: 40 },
    { id: '13', name: 'Couloir', dimmer: false, on: false, level: 0 },
  ]);
  await client.getLights();
  assert.equal(calls.cloud.length, 3, 'one login only');
  assert.ok(calls.director.every((c) => c.host === CONFIG.controller_ip && c.token));
});

test('setLevel sends SET_LEVEL, clamped to 0-100', async () => {
  const { calls, io } = fakeIo();
  const client = createControl4Client(CONFIG, io);
  await client.setLevel('12', 250);
  const { path, options } = calls.director.at(-1);
  assert.equal(path, '/api/v1/items/12/commands');
  assert.equal(options.body.command, 'SET_LEVEL');
  assert.equal(options.body.tParams.LEVEL, 100);
});

test('an expired token triggers one new login and a retry', async () => {
  const { calls, io } = fakeIo({ expireOnce: true });
  const client = createControl4Client(CONFIG, io);
  assert.equal((await client.getLights()).length, 2);
  assert.equal(calls.cloud.length, 6, 'logged in twice');
});

test('a host name with unsafe characters is refused', () => {
  assert.throws(() => createControl4Client({ ...CONFIG, controller_ip: 'a/b?x' }), /host name/);
});
