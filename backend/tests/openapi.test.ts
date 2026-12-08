import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const backendDir = join(__dirname, '..')

describe('openapi contract', () => {
  it('keeps generated types and express routes in sync', () => {
    const output = execFileSync(process.execPath, [
      join(backendDir, 'scripts/generate-openapi-types.mjs'),
      '--check'
    ], {
      cwd: backendDir,
      encoding: 'utf8'
    })
    expect(output).toContain('openapi ok')
  })
})
