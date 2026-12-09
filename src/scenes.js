// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene, declared in the
// manifest `scene_actions` and registered by index.js with `onSceneAction`.
// They receive RESOLVED fields, resolve the declared scalar `outputs`, and
// never fire a scene event as a consequence (see Runtime.setLevel).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Set a light to a brightness; 0 turns it off. A plain switch goes on from 1.
  async set_light(runtime, { fields }) {
    const light = runtime.findByExternalId(fields.device);
    if (!light) {
      throw new Error(`Unknown light: ${fields.device}`);
    }
    const level = Number(fields.level);
    if (!Number.isFinite(level)) {
      throw new Error('The brightness must be a number between 0 and 100');
    }
    logger.info(`Scene action set_light <- ${fields.device} = ${level}`);
    const updated = await runtime.setLevel(light, level);
    return { level: updated.level };
  },

  // Read the controller now, e.g. before testing the state of a light.
  async refresh_lights(runtime) {
    const ok = await runtime.refresh();
    const { total, on } = runtime.summary();
    return { refreshed: ok, lights_on: on, lights_total: total };
  },
};
