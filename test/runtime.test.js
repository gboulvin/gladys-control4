import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIGHT_CHANGED_TRIGGER, CONTROLLER_CHANGED_TRIGGER } from '../src/runtime.js';
import { createTestRuntime } from './helpers.js';

test('the first read publishes states but fires no event', async () => {
  const { gladys, runtime } = createTestRuntime();
  assert.equal(await runtime.refresh(), true);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.equal(runtime.summary().total, 2);
  assert.equal(runtime.summary().on, 1);
});

test('a light turned on at the wall fires one light_state_changed event', async () => {
  const { gladys, runtime, controller } = createTestRuntime();
  await runtime.refresh();
  controller.lights[0].on = true;
  controller.lights[0].level = 60;
  await runtime.refresh();
  await runtime.refresh();
  const events = gladys.fake.sceneEvents.filter((e) => e.key === LIGHT_CHANGED_TRIGGER);
  assert.equal(events.length, 1);
  assert.equal(events[0].data.state, 'on');
  assert.equal(events[0].data.device, gladys.externalIds('light', '12').device);
});

test('a brightness change alone fires no event', async () => {
  const { gladys, runtime, controller } = createTestRuntime();
  await runtime.refresh();
  controller.lights[1].level = 50;
  await runtime.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('losing and recovering the controller fires connection events', async () => {
  const { gladys, runtime, controller } = createTestRuntime();
  await runtime.refresh();
  controller.fail = true;
  assert.equal(await runtime.refresh(), false);
  await runtime.refresh();
  controller.fail = false;
  await runtime.refresh();
  const states = gladys.fake.sceneEvents
    .filter((e) => e.key === CONTROLLER_CHANGED_TRIGGER)
    .map((e) => e.data.state);
  assert.deepEqual(states, ['offline', 'online']);
});

test('a command updates the state without firing a scene event', async () => {
  const { gladys, runtime, controller } = createTestRuntime();
  await runtime.refresh();
  const [light] = runtime.list();
  await runtime.setPower(light, true);
  assert.deepEqual(controller.commands, [{ id: '12', level: 100 }]);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.equal(runtime.lights.get('12').on, true);
});

test('an unconfigured runtime does nothing', async () => {
  const { runtime } = createTestRuntime();
  runtime.configure({});
  assert.equal(runtime.configured, false);
  assert.equal(await runtime.refresh(), false);
});
