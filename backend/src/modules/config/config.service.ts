import { CONFIG_DEFINITIONS, CONFIG_MAP, deserializeConfigValue } from './config.definitions.js'
import type { ConfigValue } from './config.definitions.js'

type ConfigRepo = { findMany: () => Promise<Array<{ key: string; value: string }>> }

export async function getMallConfig(repo: ConfigRepo): Promise<Record<string, ConfigValue>> {
  const rows = await repo.findMany()
  const stored = new Map(rows.map(row => [row.key, row.value]))
  const result: Record<string, ConfigValue> = {}
  for (const def of CONFIG_DEFINITIONS) {
    const raw = stored.get(def.key)
    result[def.key] = raw === undefined ? def.defaultValue : deserializeConfigValue(def, raw)
  }
  return result
}

export function getConfigDefinition(key: string) {
  return CONFIG_MAP.get(key)
}

export function getConfigDefinitions() {
  return CONFIG_DEFINITIONS.map(({ key, label, group, type, options, hint }) => ({ key, label, group, type, options, hint }))
}
