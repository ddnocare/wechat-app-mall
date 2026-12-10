import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../../prisma.js'
import { requireAuth, signToken } from '../../middleware/auth.js'
import { AppError } from '../../errors.js'
import { loadConfig } from '../../config.js'
import { adminLogin, wechatLogin } from './auth.service.js'
import { getMallConfig } from '../config/config.service.js'

export const authRouter = Router()
const nicknameOf = (config: Record<string, unknown>) => String(config.defaultNickname || '家具用户')
const safeConfig = async () => {
  try { return await getMallConfig({ findMany: () => prisma.mallConfig.findMany() }) } catch { return {} }
}

authRouter.post('/admin/auth/login', async (req, res, next) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string }
    if (!username || !password) throw new AppError('E_UNAUTHORIZED', '请输入账号和密码', 400)
    const result = await adminLogin(
      { username, password },
      {
        findAdmin: name => prisma.adminUser.findUnique({ where: { username: name } }),
        compare: (plain, hash) => bcrypt.compare(plain, hash),
        sign: payload => signToken(payload, '8h'),
        now: () => new Date(),
        recordFailure: async (adminId, now) => {
          const updated = await prisma.adminUser.update({
            where: { id: adminId },
            data: { failedCount: { increment: 1 } },
            select: { failedCount: true }
          })
          if (updated.failedCount >= 5) {
            await prisma.adminUser.update({
              where: { id: adminId },
              data: { lockedUntil: new Date(now.getTime() + 15 * 60 * 1000) }
            })
          }
          return updated.failedCount
        },
        resetFailures: async adminId => {
          await prisma.adminUser.update({ where: { id: adminId }, data: { failedCount: 0, lockedUntil: null, lastLoginAt: new Date() } })
        }
      }
    )
    res.json({ code: 0, message: 'ok', data: result })
  } catch (err) {
    next(err)
  }
})

async function exchangeWechatCode(code: string): Promise<{ openid: string; unionid?: string }> {
  const config = loadConfig()
  if (!config.wxAppId || !config.wxAppSecret) {
    throw new AppError('E_WX_CONFIG_MISSING', '微信登录未配置', 500)
  }
  const url = new URL('https://api.weixin.qq.com/sns/jscode2session')
  url.searchParams.set('appid', config.wxAppId)
  url.searchParams.set('secret', config.wxAppSecret)
  url.searchParams.set('js_code', code)
  url.searchParams.set('grant_type', 'authorization_code')

  const response = await fetch(url)
  const body = await response.json() as { errcode?: number; errmsg?: string; openid?: string; unionid?: string }
  if (body.errcode || !body.openid) {
    throw new AppError('E_WECHAT_CODE_INVALID', '登录码无效，请重试', 400)
  }
  return { openid: body.openid, unionid: body.unionid }
}

authRouter.post('/auth/wechat-login', async (req, res, next) => {
  try {
    const { code } = req.body as { code?: string }
    if (!code) throw new AppError('E_WECHAT_CODE_INVALID', '登录码无效', 400)
    const config = await safeConfig()
    const defaultNickname = nicknameOf(config)
    const result = await wechatLogin(
      { code },
      {
        exchangeCode: exchangeWechatCode,
        findUser: openid => prisma.user.findUnique({ where: { openid } }),
        createUser: input => prisma.user.create({
          data: { openid: input.openid, unionid: input.unionid || null, nickname: defaultNickname }
        }),
        sign: payload => signToken(payload, '7d'),
        defaultNickname
      }
    )
    res.json({ code: 0, message: 'ok', data: result })
  } catch (err) {
    next(err)
  }
})

authRouter.get('/auth/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.sub } })
    if (!user || user.status !== 'NORMAL') throw new AppError('E_UNAUTHORIZED', '请先登录', 401)
    const config = await safeConfig()
    res.json({
      code: 0,
      message: 'ok',
      data: {
        id: user.id,
        openid: user.openid,
        nickname: user.nickname || nicknameOf(config),
        avatar: user.avatar || ''
      }
    })
  } catch (err) {
    next(err)
  }
})
