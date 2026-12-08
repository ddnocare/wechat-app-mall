import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const backendDir = join(__dirname, '..')

describe('openapi contract', () => {
  it('keeps generated types and express routes in sync', () => {
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
    const output = execFileSync(npm, ['run', 'check:openapi'], {
      cwd: backendDir,
      encoding: 'utf8',
      shell: true
    })
    expect(output).toContain('openapi ok')
  })
})
