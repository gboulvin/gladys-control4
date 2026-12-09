import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Runtime } from '../src/runtime.js';

export const CONFIG = { controller_ip: '192.168.1.50', email: 'a@b.c', password: 'secret' };

export const dimmer = { id: '12', name: 'Salon', dimmer: true, on: false, level: 0 };
export const switchLight = { id: '13', name: 'Couloir', dimmer: false, on: true, level: 100 };

/** A runtime on a fake Gladys, with a scripted controller (no network). */
export function createTestRuntime(initial = [dimmer, switchLight]) {
  const gladys = createFakeGladys();
  const controller = { lights: initial.map((l) => ({ ...l })), fail: false, commands: [] };
  const createClient = () => ({
    async getLights() {
      if (controller.fail) throw new Error('down');
      return controller.lights.map((l) => ({ ...l }));
    },
    async setLevel(id, level) {
      controller.commands.push({ id, level });
    },
    async testConnection() {
      return controller.lights.length;
    },
  });
  const runtime = new Runtime(gladys, { createClient });
  runtime.configure(CONFIG);
  return { gladys, runtime, controller };
}
