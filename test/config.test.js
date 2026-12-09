import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims text and coerces the refresh interval', () => {
  const config = normalizeConfig({
    controller_ip: ' 10.0.0.2 ',
    email: 'a@b.c',
    poll_frequency: '60',
  });
  assert.equal(config.controller_ip, '10.0.0.2');
  assert.equal(config.poll_frequency, 60);
});

test('an invalid or too short interval falls back to the default', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'x' }).poll_frequency, 30);
  assert.equal(normalizeConfig({ poll_frequency: 1 }).poll_frequency, 30);
});

test('isConfigured needs the address, the email and the password', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ controller_ip: '1.1.1.1', email: 'a' })), false);
  assert.equal(
    isConfigured(normalizeConfig({ controller_ip: '1.1.1.1', email: 'a', password: 'b' })),
    true,
  );
});
