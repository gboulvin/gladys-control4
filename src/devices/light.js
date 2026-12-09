// -----------------------------------------------------------------------------
// Device type: LIGHT (a Control4 light or switch/dimmer).
//
// Control4 hands out a numeric item id per light, stable for the project of
// the controller: it is the platform id behind the external ids. A dimmer
// carries an on/off and a brightness feature, a plain switch only on/off.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'light';

// Feature keys are forever (Gladys keys the history on them).
export const FEATURE = { ON_OFF: 'on-off', BRIGHTNESS: 'brightness' };

export function lightIds(gladys, light) {
  return gladys.externalIds(DEVICE_TYPE, light.id);
}

/** The discovery payload of one light. */
export function buildDevice(gladys, light) {
  const ids = lightIds(gladys, light);
  const features = [
    {
      name: 'On/Off',
      external_id: ids.feature(FEATURE.ON_OFF),
      category: DEVICE_FEATURE_CATEGORIES.LIGHT,
      type: DEVICE_FEATURE_TYPES.LIGHT.BINARY,
      min: 0,
      max: 1,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    },
  ];
  if (light.dimmer) {
    features.push({
      name: 'Brightness',
      external_id: ids.feature(FEATURE.BRIGHTNESS),
      category: DEVICE_FEATURE_CATEGORIES.LIGHT,
      type: DEVICE_FEATURE_TYPES.LIGHT.BRIGHTNESS,
      unit: DEVICE_FEATURE_UNITS.PERCENT,
      min: 0,
      max: 100,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    });
  }
  return { name: light.name, external_id: ids.device, features };
}
