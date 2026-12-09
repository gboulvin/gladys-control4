import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { dimmer, switchLight } from './helpers.js';

const gladys = createFakeGladys();

test('Gladys accepts the discovery payload', async () => {
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, [dimmer, switchLight]));
  assert.equal(fresh.fake.discoveredDevices.length, 2);
});

test('a dimmer has on/off and brightness, a switch only on/off', () => {
  const [d, s] = buildDiscoveredDevices(gladys, [dimmer, switchLight]);
  assert.equal(d.features.length, 2);
  assert.equal(s.features.length, 1);
  assert.equal(d.name, 'Salon');
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, [dimmer, switchLight])) {
    for (const f of device.features) {
      assert.ok(f.name);
      assert.ok(Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('external ids are built from the Control4 item id', () => {
  const [d] = buildDiscoveredDevices(gladys, [dimmer]);
  assert.equal(d.external_id, gladys.externalIds('light', '12').device);
});
