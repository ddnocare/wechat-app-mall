import type { AdminUser } from '@prisma/client'
import { AppError } from '../../errors.js'
import type { TokenPayload } from '../../middleware/auth.js'

export interface AdminLoginDeps {
  findAdmin: (username: string) => Promise<AdminUser | null>
  compare: (plain: string, hash: string) => Promise<boolean>
  sign: (payload: TokenPayload) => string
  now: () => Date
  recordFailure?: (adminId: number, failedCount: number, now: Date) => Promise<void>
  resetFailures?: (adminId: number) => Promise<void>
}

export async function adminLogin(
  input: { username: string; password: string },
  deps: AdminLoginDeps
): Promise<{ token: string; adminId: number; username: string }> {
  const admin = await deps.findAdmin(input.username)
  if (!admin) throw new AppError('E_ADMIN_NOT_FOUND', '账号或密码错误', 401)
  if (admin.status !== 'NORMAL') throw new AppError('E_ADMIN_DISABLED', '账号已停用，请联系管理员', 401)
  if (admin.lockedUntil && admin.lockedUntil > deps.now()) throw new AppError('E_ADMIN_LOCKED', '尝试次数过多，请 15 分钟后再试', 401)
  const now = deps.now()
  const ok = await deps.compare(input.password, admin.passwordHash)
  if (!ok) {
    const failedCount = admin.failedCount + 1
    if (deps.recordFailure) await deps.recordFailure(admin.id, failedCount, now)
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
