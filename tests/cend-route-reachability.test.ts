import { createRequire } from 'node:module'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const appJson = require('../app.json')

const root = join(__dirname, '..')
const registered = new Set<string>(appJson.pages)

function jsFiles(dir: string, result: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name)
    if (statSync(file).isDirectory()) jsFiles(file, result)
    else if (file.endsWith('.js')) result.push(file)
  }
  return result
}

describe('C-end route reachability', () => {
  it('does not navigate from registered pages to unregistered pages', () => {
    const leaks: string[] = []
    for (const file of jsFiles(join(root, 'pages'))) {
      const relative = file.slice(root.length + 1).replace(/\\/g, '/').replace(/\.js$/, '')
      if (!registered.has(relative)) continue
      const source = readFileSync(file, 'utf8')
      for (const match of source.matchAll(/['"`](\/(?:pages|packageStreamMedia|packageCps|packageFx)\/[^'"`]+)['"`]/g)) {
        const target = match[1].split('?')[0].replace(/^\//, '').replace(/\/$/, '')
        if (!registered.has(target)) leaks.push(`${relative} -> ${match[1]}`)
      }
    }
    expect(leaks).toEqual([])
  })

  it('does not expose the unsupported phone-number login entry', () => {
    const wxml = readFileSync(join(root, 'pages/login/index.wxml'), 'utf8')
    expect(wxml).not.toContain('open-type="getPhoneNumber"')
  })

  it('does not expose hidden pages in the tabBar', () => {
    expect(appJson.tabBar.list.map((item: any) => item.pagePath)).toEqual([
      'pages/index/index',
      'pages/category/category',
      'pages/shop-cart/index',
      'pages/my/index'
    ])
  })
})
