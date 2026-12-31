/** Host half of dsh-plugin-immersive-ui: durable state, local media and HTTP routes. */

import os from 'node:os'
import path from 'node:path'
import { PACKAGE_NAME, PLUGIN_ID } from './src/constants.js'
import { registerRoutes } from './src/routes.js'
import { ImmersiveStore } from './src/store.js'

export const inject = ['webServer']

/**
 * Resolve the plugin's data directory.
 * @param {unknown} config - the plugin row configuration.
 * @param {{ env?: NodeJS.ProcessEnv, home?: string }} [context] - injectable environment for tests.
 * @returns {string} an absolute directory path.
 */
export function resolveDataDir(config, { env = process.env, home = os.homedir() } = {}) {
  const configured = config !== null && typeof config === 'object' && typeof config.dataDir === 'string'
    ? config.dataDir.trim()
    : ''
  if (configured !== '') return path.resolve(configured)
  const fromEnv = typeof env.DSH_IMMERSIVE_UI_DATA_DIR === 'string'
    ? env.DSH_IMMERSIVE_UI_DATA_DIR.trim()
    : ''
  if (fromEnv !== '') return path.resolve(fromEnv)
  const dshHome = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== ''
    ? env.DSH_HOME.trim()
    : path.join(home, '.dsh')
  return path.join(dshHome, PLUGIN_ID)
}

/**
 * Activate the Host plugin.
 * @param {object} ctx - the Host plugin context.
 * @param {unknown} config - optional `{ dataDir }` row configuration.
 */
export function apply(ctx, config) {
  const store = new ImmersiveStore({
    dataDir: resolveDataDir(config),
    logger: ctx.logger,
  }).init()
  registerRoutes(ctx, store)
}

export { PACKAGE_NAME, PLUGIN_ID }
