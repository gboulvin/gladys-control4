// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The
// handlers are registered BEFORE connect(); the Control4 logic lives in
// src/runtime.js and src/control4.js.
//
// The Gladys supervisor provides GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN
// and GLADYS_INTEGRATION_SELECTOR: `new GladysIntegration()` reads them.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { Runtime } from './src/runtime.js';
import { buildDiscoveredDevices } from './src/devices/index.js';
import { FEATURE, lightIds } from './src/devices/light.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const runtime = new Runtime(gladys);

async function publishDevices() {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, runtime.list()));
}

// Read the controller, then re-publish the devices and refresh the dashboards.
async function syncFromController() {
  await runtime.refresh();
  await publishDevices();
  refreshWidgets(gladys);
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the lights of the controller');
  await runtime.refresh();
  await publishDevices();
});

// --- Command: the user acts on a light ---------------------------------------
gladys.onSetValue(async (device, feature, value) => {
  const light = runtime.findByExternalId(device.external_id);
  if (!light) {
    throw new Error(`Unknown light ${device.external_id}`);
  }
  const ids = lightIds(gladys, light);
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  if (feature.external_id === ids.feature(FEATURE.ON_OFF)) {
    await runtime.setPower(light, value === 1);
  } else if (feature.external_id === ids.feature(FEATURE.BRIGHTNESS)) {
    await runtime.setLevel(light, Number(value));
  } else {
    throw new Error(`Unknown feature ${feature.external_id}`);
  }
});

// --- Manifest action: the "Test the connection" button -----------------------
gladys.onAction('test_connection', async () => {
  if (!runtime.configured) {
    return {
      en: 'Fill in the controller address, the email and the password first.',
      fr: "Renseignez d'abord l'adresse du contrôleur, l'email et le mot de passe.",
      de: 'Geben Sie zuerst Controller-Adresse, E-Mail und Passwort ein.',
      es: 'Primero indique la dirección del controlador, el correo y la contraseña.',
    };
  }
  try {
    const count = await runtime.client.testConnection();
    return {
      en: `Connected: ${count} light(s) found.`,
      fr: `Connecté : ${count} lampe(s) trouvée(s).`,
      de: `Verbunden: ${count} Licht(er) gefunden.`,
      es: `Conectado: ${count} luz/luces encontrada(s).`,
    };
  } catch (err) {
    logger.warn(`Connection test failed: ${err.message}`);
    return {
      en: 'Connection failed: check the address, the email and the password.',
      fr: "Échec de la connexion : vérifiez l'adresse, l'email et le mot de passe.",
      de: 'Verbindung fehlgeschlagen: Adresse, E-Mail und Passwort prüfen.',
      es: 'Conexión fallida: compruebe la dirección, el correo y la contraseña.',
    };
  }
});

// --- Scene actions -----------------------------------------------------------
// Scene TRIGGERS need no handler: the runtime fires them (src/runtime.js).
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(runtime, { fields }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(runtime, request));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(runtime, { actionKey, params, settings }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  runtime.configure(newConfig);
  await syncFromController();
  runtime.startPolling();
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    runtime.configure(await gladys.getConfig());
    if (!runtime.configured) {
      await gladys.setConnectionStatus(false, {
        en: 'Fill in the controller address and the Control4 account.',
        fr: "Renseignez l'adresse du contrôleur et le compte Control4.",
        de: 'Controller-Adresse und Control4-Konto eintragen.',
        es: 'Indique la dirección del controlador y la cuenta Control4.',
      });
      return;
    }
    await syncFromController();
    runtime.startPolling();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.on('disconnected', () => runtime.stopPolling());

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  runtime.stopPolling();
});

logger.info('Starting the Control4 integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
