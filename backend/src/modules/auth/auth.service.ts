import type { AdminUser, User } from '@prisma/client'
import { AppError } from '../../errors.js'
import type { TokenPayload } from '../../middleware/auth.js'

export interface AdminLoginDeps {
  findAdmin: (username: string) => Promise<AdminUser | null>
  compare: (plain: string, hash: string) => Promise<boolean>
  sign: (payload: TokenPayload) => string
  now: () => Date
  recordFailure?: (adminId: number, now: Date) => Promise<number>
  resetFailures?: (adminId: number) => Promise<void>
}

export async function adminLogin(
  input: { username: string; password: string },
  deps: AdminLoginDeps
): Promise<{ token: string; adminId: number; username: string }> {
  const admin = await deps.findAdmin(input.username)
  if (!admin) throw new AppError('E_BAD_CREDENTIAL', '账号或密码错误', 401)
  if (admin.status !== 'NORMAL') throw new AppError('E_ADMIN_DISABLED', '账号已停用，请联系管理员', 401)
  if (admin.lockedUntil && admin.lockedUntil > deps.now()) throw new AppError('E_ADMIN_LOCKED', '尝试次数过多，请 15 分钟后再试', 401)
  const now = deps.now()
  const ok = await deps.compare(input.password, admin.passwordHash)
  if (!ok) {
    const failedCount = deps.recordFailure
      ? await deps.recordFailure(admin.id, now)
      : admin.failedCount + 1
    if (failedCount >= 5) throw new AppError('E_ADMIN_LOCKED', '尝试次数过多，请 15 分钟后再试', 401)
    throw new AppError('E_BAD_CREDENTIAL', '账号或密码错误', 401)
  }
  if (deps.resetFailures) await deps.resetFailures(admin.id)
  return {
    token: deps.sign({ sub: admin.id, role: 'ADMIN' }),
    adminId: admin.id,
    username: admin.username
  }
}

export interface WechatLoginDeps {
  exchangeCode: (code: string) => Promise<{ openid: string; unionid?: string }>
  findUser: (openid: string) => Promise<User | null>
  createUser: (input: { openid: string; unionid?: string }) => Promise<User>
  sign: (payload: TokenPayload) => string
  defaultNickname?: string
}

export async function wechatLogin(
  input: { code: string },
  deps: WechatLoginDeps
): Promise<{ token: string; userInfo: { id: number; openid: string; nickname: string; avatar: string } }> {
  if (!input.code) throw new AppError('E_WECHAT_CODE_INVALID', '登录码无效', 400)

  let session: { openid: string; unionid?: string }
  try {
    session = await deps.exchangeCode(input.code)
  } catch (err) {
    if (err instanceof AppError) throw err
    throw new AppError('E_WECHAT_CODE_INVALID', '登录码无效，请重试', 400)
  }
  if (!session || !session.openid) {
    throw new AppError('E_WECHAT_CODE_INVALID', '登录码无效', 400)
  }

  let user = await deps.findUser(session.openid)
  if (!user) {
    try {
      user = await deps.createUser({ openid: session.openid, unionid: session.unionid })
    } catch (err) {
      if ((err as { code?: string }).code !== 'P2002') throw err
      user = await deps.findUser(session.openid)
      if (!user) throw err
    }
  }
  if (user.status !== 'NORMAL') throw new AppError('E_USER_DISABLED', '账号已禁用', 403)

  return {
    token: deps.sign({ sub: user.id, role: 'USER' }),
    userInfo: {
      id: user.id,
      openid: user.openid,
      nickname: user.nickname || deps.defaultNickname || '家具用户',
      avatar: user.avatar || ''
    }
  }
}
