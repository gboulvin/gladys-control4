// -----------------------------------------------------------------------------
// Devices: the Control4 lights are discovered at runtime (see src/runtime.js),
// one Gladys device per light. This module only builds the discovery payload.
// -----------------------------------------------------------------------------

import { buildDevice } from './light.js';

/** Discovery payload for Gladys: one device per light of the controller. */
export function buildDiscoveredDevices(gladys, lights) {
  return lights.map((light) => buildDevice(gladys, light));
}
