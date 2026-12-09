// -----------------------------------------------------------------------------
// Runtime state of the integration: the controller client, the lights last
// seen, and the logic that keeps Gladys in sync (states, scene triggers,
// connection status). index.js, the scene actions and the widget all go
// through it.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './config.js';
import { createControl4Client } from './control4.js';
import { FEATURE, lightIds } from './devices/light.js';

const logger = createLogger({ name: 'runtime' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const LIGHT_CHANGED_TRIGGER = 'light_state_changed';
export const CONTROLLER_CHANGED_TRIGGER = 'controller_connection_changed';
export const SCENE_TRIGGER_KEYS = [LIGHT_CHANGED_TRIGGER, CONTROLLER_CHANGED_TRIGGER];

export class Runtime {
  constructor(gladys, { createClient = createControl4Client, io } = {}) {
    this.gladys = gladys;
    this.createClient = createClient;
    this.io = io;
    this.config = normalizeConfig();
    this.client = null;
    this.lights = new Map(); // item id -> last known light
    this.online = null; // null until the first read
    this.timer = null;
  }

  configure(rawConfig) {
    this.config = normalizeConfig(rawConfig);
    this.client = null;
    this.online = null;
    if (isConfigured(this.config)) {
      try {
        this.client = this.createClient(this.config, this.io);
      } catch (err) {
        logger.error(`Invalid configuration: ${err.message}`);
      }
    }
  }

  get configured() {
    return this.client !== null;
  }

  /** Lights last seen, as an array. */
  list() {
    return [...this.lights.values()];
  }

  findByExternalId(externalId) {
    return this.list().find((light) => lightIds(this.gladys, light).device === externalId);
  }

  /** Read the controller: publish changed states, fire the scene triggers. */
  async refresh() {
    if (!this.client) {
      return false;
    }
    let found;
    try {
      found = await this.client.getLights();
    } catch (err) {
      logger.warn(`Controller unreachable: ${err.message}`);
      await this.#setOnline(false);
      return false;
    }
    await this.#setOnline(true);
    for (const light of found) {
      const previous = this.lights.get(light.id);
      this.lights.set(light.id, light);
      await this.#publishLight(light, previous);
    }
    return true;
  }

  async #publishLight(light, previous) {
    const ids = lightIds(this.gladys, light);
    const changed = !previous || previous.on !== light.on || previous.level !== light.level;
    if (!changed) {
      return;
    }
    try {
      await this.gladys.publishState(ids.feature(FEATURE.ON_OFF), light.on ? 1 : 0);
      if (light.dimmer) {
        await this.gladys.publishState(ids.feature(FEATURE.BRIGHTNESS), light.level);
      }
    } catch (err) {
      // Not created in Gladys yet: nothing to update.
      logger.debug(`publishState skipped for ${ids.device}: ${err.message}`);
    }
    // One event per TRANSITION, never on the first read nor on a brightness
    // change alone (the core admits 300 events per minute).
    if (previous && previous.on !== light.on) {
      await this.#fire(LIGHT_CHANGED_TRIGGER, {
        device: ids.device,
        state: light.on ? 'on' : 'off',
        level: light.level,
        name: light.name,
      });
    }
  }

  async #setOnline(online) {
    const previous = this.online;
    this.online = online;
    if (previous === online) {
      return;
    }
    await this.gladys
      .setConnectionStatus(
        online,
        online
          ? undefined
          : {
              en: 'The Control4 controller is unreachable.',
              fr: 'Le contrôleur Control4 est injoignable.',
              de: 'Der Control4-Controller ist nicht erreichbar.',
              es: 'No se puede acceder al controlador Control4.',
            },
      )
      .catch(() => {});
    if (previous !== null) {
      await this.#fire(CONTROLLER_CHANGED_TRIGGER, { state: online ? 'online' : 'offline' });
    }
  }

  async #fire(key, data) {
    try {
      await this.gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }

  /**
   * Set a light to a level. The cache and the states are updated here, WITHOUT
   * a scene event: an action must never fire the trigger of a scene that could
   * run it again.
   */
  async setLevel(light, level) {
    if (!this.client) {
      throw new Error('The integration is not configured');
    }
    const value = Math.max(0, Math.min(100, Math.round(level)));
    await this.client.setLevel(light.id, value);
    const updated = {
      ...light,
      on: value > 0,
      level: light.dimmer ? value : value > 0 ? 100 : 0,
    };
    this.lights.set(light.id, updated);
    await this.#publishLight(updated, undefined);
    return updated;
  }

  /** Power command of a feature: turning a dimmer on goes back to full. */
  setPower(light, on) {
    return this.setLevel(light, on ? 100 : 0);
  }

  /** Start the periodic read; returns the cleanup function. */
  startPolling() {
    this.stopPolling();
    this.timer = setInterval(() => {
      this.refresh().catch((err) => logger.error('Refresh failed', err));
    }, this.config.poll_frequency * 1000);
    return () => this.stopPolling();
  }

  stopPolling() {
    clearInterval(this.timer);
    this.timer = null;
  }

  /** Counts for the widget and the scene action. */
  summary() {
    const lights = this.list();
    return { total: lights.length, on: lights.filter((light) => light.on).length };
  }
}
