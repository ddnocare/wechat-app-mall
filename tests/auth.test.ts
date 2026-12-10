import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const require = createRequire(import.meta.url)

describe('auth', () => {
  beforeEach(() => {
    globalThis.wx = {
      getStorageSync: vi.fn(() => ''),
      setStorageSync: vi.fn(),
      removeStorageSync: vi.fn(),
      checkSession: vi.fn(({ fail }) => fail()),
      login: vi.fn(({ success }) => success({ code: 'code-1' })),
      showToast: vi.fn(),
      request: vi.fn(({ success }) => success({
        data: { code: 0, data: { token: 'new-token', adminId: 1, userInfo: { id: 7, openid: 'openid-1' } } }
      }))
    } as any
  })

  afterEach(() => {
    delete (globalThis as any).App
  })

  it('logs in silently and stores token/uid', async () => {
    const AUTH = require('../utils/auth')
    const res = await AUTH.login()
    expect(res.code).toBe(0)
    expect(wx.setStorageSync).toHaveBeenCalledWith('token', 'new-token')
    expect(wx.setStorageSync).toHaveBeenCalledWith('uid', 7)
  })

  it('does not notify pages when silent login fails', async () => {
    let options: any
    ;(globalThis as any).App = vi.fn((value: any) => { options = value })
    const AUTH = require('../utils/auth')
    vi.spyOn(AUTH, 'checkHasLogined').mockResolvedValue(false)
    vi.spyOn(AUTH, 'login').mockResolvedValue({ code: 'E_WECHAT_CODE_INVALID', msg: '登录失败' })

    require('../app.js')
    const notified = vi.fn()
    options.loginOK = notified
    await options.onShow()

    expect(notified).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })

  it('shows the login failure before notifying pages in app source', () => {
    const source = readFileSync(join(__dirname, '../app.js'), 'utf8')
    expect(source).toContain('if (result && result.code !== 0) throw result')
    expect(source).not.toContain('.catch(() => undefined)\n      .then(() => this.notifyLoginOK())')
    expect(source).toContain("wx.showToast({ title: err.msg, icon: 'none' })")
  })
})
