// -----------------------------------------------------------------------------
// Dashboard widget: the lights of the controller at a glance, with live tiles
// bound to the device features and a button to turn everything off.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, lightIds } from './devices/light.js';

const logger = createLogger({ name: 'widgets' });

export const LIGHTS_STATUS_WIDGET = 'lights_status';
const ACTIONS = { ALL_OFF: 'all_off' };
// Live tiles per widget: keep the content under the core's budget.
const MAX_TILES = 6;

export const WIDGETS = {
  [LIGHTS_STATUS_WIDGET]: {
    async get(runtime, { gladys = runtime.gladys } = {}) {
      logger.debug(`onWidgetGet <- ${LIGHTS_STATUS_WIDGET}`);
      const { total, on } = runtime.summary();
      const online = runtime.online;
      const connection =
        online === true
          ? {
              value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
              color: WIDGET_COLORS.SUCCESS,
            }
          : online === false
            ? {
                value: {
                  en: 'Unreachable',
                  fr: 'Injoignable',
                  de: 'Nicht erreichbar',
                  es: 'Inaccesible',
                },
                color: WIDGET_COLORS.DANGER,
              }
            : {
                value: {
                  en: 'Not connected',
                  fr: 'Non connecté',
                  de: 'Nicht verbunden',
                  es: 'No conectado',
                },
                color: WIDGET_COLORS.NEUTRAL,
              };
      const tiles = runtime
        .list()
        .slice(0, MAX_TILES)
        .map((light) => ({
          type: 'value',
          label: light.name.slice(0, 40),
          icon: 'lightbulb',
          device_feature: lightIds(gladys, light).feature(FEATURE.ON_OFF),
        }));
      return {
        ttl_seconds: 120,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Controller', fr: 'Contrôleur', de: 'Controller', es: 'Controlador' },
                icon: 'wifi',
                ...connection,
              },
              {
                label: {
                  en: 'Lights on',
                  fr: 'Lampes allumées',
                  de: 'Lichter an',
                  es: 'Luces encendidas',
                },
                icon: 'lightbulb',
                value: `${on} / ${total}`,
                color: on > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          ...tiles,
          {
            type: 'button',
            label: {
              en: 'Turn all lights off',
              fr: 'Tout éteindre',
              de: 'Alle Lichter ausschalten',
              es: 'Apagar todas las luces',
            },
            icon: 'power',
            style: 'secondary',
            action: { key: ACTIONS.ALL_OFF, params: {} },
          },
        ],
      };
    },

    async action(runtime, { actionKey }) {
      logger.info(`onWidgetAction <- ${LIGHTS_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.ALL_OFF) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const lit = runtime.list().filter((light) => light.on);
      for (const light of lit) {
        await runtime.setPower(light, false);
      }
      return {
        en: `${lit.length} light(s) turned off.`,
        fr: `${lit.length} lampe(s) éteinte(s).`,
        de: `${lit.length} Licht(er) ausgeschaltet.`,
        es: `${lit.length} luz/luces apagada(s).`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
