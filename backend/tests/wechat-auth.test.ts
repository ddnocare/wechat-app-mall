import { describe, expect, it } from 'vitest'
import { wechatLogin } from '../src/modules/auth/auth.service'

const user = { id: 7, openid: 'openid-1', nickname: null, avatar: null, status: 'NORMAL' }

describe('wechatLogin', () => {
  const deps = {
    exchangeCode: async (code: string) => code === 'code-1'
      ? { openid: 'openid-1', unionid: undefined }
      : Promise.reject({ code: 'E_WECHAT_CODE_INVALID', message: '登录码无效' }),
    findUser: async (openid: string) => openid === 'openid-1' ? user : null,
    createUser: async () => user,
    sign: () => 'user-token'
  }

  it('returns token and user info for an existing user', async () => {
    const result = await wechatLogin({ code: 'code-1' }, deps)
    expect(result.token).toBe('user-token')
    expect(result.userInfo).toMatchObject({ id: 7, openid: 'openid-1' })
  })

  it('rejects an invalid wechat code', async () => {
    await expect(wechatLogin({ code: 'bad' }, deps)).rejects.toMatchObject({
      code: 'E_WECHAT_CODE_INVALID'
    })
  })
})
