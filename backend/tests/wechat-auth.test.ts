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

  it('recovers when a concurrent first login already created the user', async () => {
    let findCalls = 0
    const result = await wechatLogin({ code: 'code-1' }, {
      ...deps,
      findUser: async () => {
        findCalls++
        return findCalls === 1 ? null : user
      },
      createUser: async () => { throw { code: 'P2002' } }
    })
    expect(result.userInfo.id).toBe(7)
    expect(findCalls).toBe(2)
  })

  it('rejects an invalid wechat code', async () => {
    await expect(wechatLogin({ code: 'bad' }, deps)).rejects.toMatchObject({
      code: 'E_WECHAT_CODE_INVALID'
    })
  })
})
