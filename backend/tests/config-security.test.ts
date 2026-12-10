import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadConfig } from '../src/config.js'

describe('config security', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('rejects a missing or example JWT secret', () => {
    vi.stubEnv('JWT_SECRET', '')
    expect(() => loadConfig()).toThrow(/JWT_SECRET/)
    vi.stubEnv('JWT_SECRET', 'replace-with-a-long-random-string')
    expect(() => loadConfig()).toThrow(/JWT_SECRET/)
  })

  it('accepts a sufficiently long random secret', () => {
    vi.stubEnv('JWT_SECRET', 'a-long-random-secret-2026-12-09')
    expect(() => loadConfig()).not.toThrow()
  })

  it('rejects an invalid port', () => {
    vi.stubEnv('JWT_SECRET', 'a-long-random-secret-2026-12-09')
    vi.stubEnv('PORT', 'abc')
    expect(() => loadConfig()).toThrow(/PORT/)
  })

  it('verifies JWTs with an explicit algorithm allowlist', () => {
    const auth = readFileSync(join(__dirname, '../src/middleware/auth.ts'), 'utf8')
    expect(auth).toMatch(/algorithms:\s*\['HS256'\]/)
  })
})
