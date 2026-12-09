import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { LIGHTS_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { createTestRuntime } from './helpers.js';

const widget = WIDGETS[LIGHTS_STATUS_WIDGET];

test('the content is valid, before and after the first read', async () => {
  const { runtime } = createTestRuntime();
  assert.deepEqual(validateWidgetContent(await widget.get(runtime, {})), []);
  await runtime.refresh();
  assert.deepEqual(validateWidgetContent(await widget.get(runtime, {})), []);
});

test('the live tiles reference published features', async () => {
  const { gladys, runtime } = createTestRuntime();
  await runtime.refresh();
  const ids = new Set(
    buildDiscoveredDevices(gladys, runtime.list()).flatMap((d) =>
      d.features.map((f) => f.external_id),
    ),
  );
  const tiles = (await widget.get(runtime, {})).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('the all-off button turns the lit lights off and answers a short toast', async () => {
  const { runtime, controller } = createTestRuntime();
  await runtime.refresh();
  const { action } = (await widget.get(runtime, {})).components.find((c) => c.type === 'button');
  const toast = await widget.action(runtime, { actionKey: action.key, params: {}, settings: {} });
  assert.deepEqual(controller.commands, [{ id: '13', level: 0 }]);
  assert.ok(toast.en && toast.en.length <= 200);
});

test('an unknown widget action fails', async () => {
  const { runtime } = createTestRuntime();
  await assert.rejects(widget.action(runtime, { actionKey: 'nope' }), /Unknown widget action/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
