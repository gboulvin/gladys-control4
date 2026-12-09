// -----------------------------------------------------------------------------
// Control4 client.
//
// Control4 has no public API: this follows the protocol documented by the
// pyControl4 library, the one Home Assistant uses.
//   1. The Control4 account (email + password) is exchanged ONCE with the
//      Control4 cloud for a short-lived "director" token of the user's
//      controller. This is the only cloud call.
//   2. Everything else (listing the lights, reading and changing them) talks to
//      the controller on the local network, over HTTPS on port 443. The
//      controller uses a self-signed certificate, so verification is disabled
//      for that single, user-provided address.
//
// The network layer is injectable (`cloud`, `director`) so the tests never
// touch the network.
// -----------------------------------------------------------------------------

import https from 'node:https';

const CLOUD = 'https://apis.control4.com';
// Public application key of the Control4 mobile apps, shared by every
// third-party client (it identifies the app, not the user).
const APPLICATION_KEY = '78f6791373d61bea49fdb9fb8897f1f3af193f11';
const TIMEOUT_MS = 10_000;
const HOST_PATTERN = /^[A-Za-z0-9.:-]+$/;

export class Control4Error extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'Control4Error';
    this.status = status;
  }
}

async function cloudRequest(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${CLOUD}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Control4Error(`Control4 cloud answered HTTP ${response.status}`, response.status);
  }
  return response.json();
}

function directorRequest(host, token, path, { method = 'GET', body } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : undefined;
    const req = https.request(
      {
        host,
        port: 443,
        path,
        method,
        timeout: TIMEOUT_MS,
        // Self-signed controller certificate, on the LAN address the user typed.
        rejectUnauthorized: false,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          text += chunk;
        });
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Control4Error(`Controller answered HTTP ${res.statusCode}`, res.statusCode));
            return;
          }
          try {
            resolve(text ? JSON.parse(text) : null);
          } catch {
            reject(new Control4Error('Controller sent an unreadable answer'));
          }
        });
      },
    );
    req.on('timeout', () => req.destroy(new Control4Error('Controller did not answer in time')));
    req.on('error', reject);
    req.end(payload);
  });
}

/**
 * Create a client for one controller.
 * @param {{ controller_ip: string, email: string, password: string }} config
 * @param {{ cloud?: Function, director?: Function }} [io] injectable network layer
 */
export function createControl4Client(config, io = {}) {
  const cloud = io.cloud ?? cloudRequest;
  const director = io.director ?? directorRequest;
  if (!HOST_PATTERN.test(config.controller_ip)) {
    throw new Control4Error('The controller address is not a valid host name or IP address');
  }
  let directorToken = null;

  async function authenticate() {
    const login = await cloud('/authentication/v1/rest', {
      method: 'POST',
      body: {
        clientInfo: {
          device: {
            deviceName: 'Gladys',
            deviceUUID: '0000000000000000',
            make: 'Gladys',
            model: 'Gladys',
            os: 'Android',
            osVersion: '10',
          },
          userInfo: {
            applicationKey: APPLICATION_KEY,
            password: config.password,
            userName: config.email,
          },
        },
      },
    });
    const accountToken = login?.authToken?.token;
    const accounts = await cloud('/account/v3/rest/accounts', { token: accountToken });
    const commonName = accounts?.account?.controllerCommonName;
    if (!accountToken || !commonName) {
      throw new Control4Error('No Control4 controller found on this account');
    }
    const authorization = await cloud('/authentication/v1/rest/authorization', {
      method: 'POST',
      token: accountToken,
      body: { serviceInfo: { commonName, services: 'director' } },
    });
    directorToken = authorization?.authToken?.token;
    if (!directorToken) {
      throw new Control4Error('The Control4 cloud refused the controller token');
    }
  }

  // The director token expires: on a 401, log in again once and retry.
  async function call(path, options) {
    if (!directorToken) {
      await authenticate();
    }
    try {
      return await director(config.controller_ip, directorToken, path, options);
    } catch (err) {
      if (err.status !== 401) {
        throw err;
      }
      await authenticate();
      return director(config.controller_ip, directorToken, path, options);
    }
  }

  return {
    /**
     * Every light of the controller with its state:
     * `{ id, name, dimmer, on, level }` (level 0-100, 0 or 100 for a switch).
     */
    async getLights() {
      const items = await call('/api/v1/categories/lights');
      const lights = (Array.isArray(items) ? items : []).filter((item) => item?.id !== undefined);
      if (lights.length === 0) {
        return [];
      }
      const variables = await call('/api/v1/items/variables?varnames=LIGHT_STATE,LIGHT_LEVEL');
      const read = (id, varName) =>
        (Array.isArray(variables) ? variables : []).find(
          (v) => Number(v.id) === Number(id) && v.varName === varName,
        )?.value;
      return lights.map((item) => {
        const dimmer = item.capabilities?.dimmer === true;
        const level = Math.max(0, Math.min(100, Number(read(item.id, 'LIGHT_LEVEL')) || 0));
        const state = Number(read(item.id, 'LIGHT_STATE'));
        const on =
          Number.isFinite(state) && read(item.id, 'LIGHT_STATE') !== undefined
            ? state > 0
            : level > 0;
        return {
          id: String(item.id),
          name: String(item.name ?? `Light ${item.id}`),
          dimmer,
          on,
          level: dimmer ? level : on ? 100 : 0,
        };
      });
    },

    /** Set a light to a level (0 = off, 100 = full) with the SET_LEVEL command. */
    async setLevel(id, level) {
      const LEVEL = Math.max(0, Math.min(100, Math.round(level)));
      await call(`/api/v1/items/${encodeURIComponent(id)}/commands`, {
        method: 'POST',
        body: { async: true, command: 'SET_LEVEL', tParams: { LEVEL } },
      });
    },

    /** Log in and read the lights: used by the "test the connection" action. */
    async testConnection() {
      directorToken = null;
      return (await this.getLights()).length;
    },
  };
}
