// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema` (the SDK fetches it and notifies every change).
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  controller_ip: '',
  email: '',
  password: '',
  // Seconds between two reads of the controller (lights changed by a wall
  // keypad or the Control4 app are noticed at that pace).
  poll_frequency: 30,
};

/**
 * Merge the user config with the defaults and force the types (a form can send
 * numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    controller_ip: String(raw.controller_ip ?? '').trim(),
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(poll) && poll >= 5 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the three values needed to reach the controller are filled in. */
export function isConfigured(config) {
  return Boolean(config.controller_ip && config.email && config.password);
}
