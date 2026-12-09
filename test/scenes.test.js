import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { LIGHT_CHANGED_TRIGGER, CONTROLLER_CHANGED_TRIGGER } from '../src/runtime.js';
import { createTestRuntime } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const declaration = (key) => manifest.scene_actions.find((a) => a.key === key);

test('set_light sets the brightness and returns only declared outputs', async () => {
  const { gladys, runtime, controller } = createTestRuntime();
  await runtime.refresh();
  const outputs = await SCENE_ACTIONS.set_light(runtime, {
    fields: { device: gladys.externalIds('light', '12').device, level: 70 },
  });
  assert.deepEqual(outputs, { level: 70 });
  assert.deepEqual(controller.commands, [{ id: '12', level: 70 }]);
  for (const key of Object.keys(outputs)) {
    assert.ok(keysOf(declaration('set_light').outputs).includes(key));
  }
});

test('set_light fails on an unknown light or a bad level', async () => {
  const { gladys, runtime } = createTestRuntime();
  await runtime.refresh();
  await assert.rejects(SCENE_ACTIONS.set_light(runtime, { fields: { device: 'x', level: 1 } }));
  await assert.rejects(
    SCENE_ACTIONS.set_light(runtime, {
      fields: { device: gladys.externalIds('light', '12').device, level: 'abc' },
    }),
    /between 0 and 100/,
  );
});

test('refresh_lights counts the lights and declares its outputs', async () => {
  const { runtime } = createTestRuntime();
  const outputs = await SCENE_ACTIONS.refresh_lights(runtime);
  assert.deepEqual(outputs, { refreshed: true, lights_on: 1, lights_total: 2 });
  for (const key of Object.keys(outputs)) {
    assert.ok(keysOf(declaration('refresh_lights').outputs).includes(key));
  }
});

test('fired trigger data only carries declared keys', async () => {
  const { gladys, runtime, controller } = createTestRuntime();
  await runtime.refresh();
  controller.lights[0].on = true;
  controller.fail = false;
  await runtime.refresh();
  controller.fail = true;
  await runtime.refresh();
  for (const event of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === event.key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const key of Object.keys(event.data)) {
      assert.ok(declared.includes(key), `${event.key}: data.${key} is not declared`);
    }
  }
  assert.deepEqual(
    new Set(gladys.fake.sceneEvents.map((e) => e.key)),
    new Set([LIGHT_CHANGED_TRIGGER, CONTROLLER_CHANGED_TRIGGER]),
  );
});
