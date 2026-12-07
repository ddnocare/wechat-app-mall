import { AppError } from '../../errors.js'

export interface AdminUserRepo {
  list: () => Promise<unknown[]>
  create: (username: string, passwordHash: string) => Promise<unknown>
  find: (id: number) => Promise<{ id: number; username: string; status: string } | null>
  setStatus: (id: number, status: string) => Promise<unknown>
  hash: (plain: string) => Promise<string>
}

export function createAdminUserService(repo: AdminUserRepo) {
  return {
    list: () => repo.list(),
    async create(username: string, password: string) {
      return repo.create(username, await repo.hash(password))
    },
    async setStatus(actorId: number, targetId: number, status: 'NORMAL' | 'DISABLED') {
      if (actorId === targetId && status === 'DISABLED') {
        throw new AppError('E_ADMIN_FORBIDDEN', '不能禁用自己', 403)
      }
      const target = await repo.find(targetId)
      if (!target) throw new AppError('E_ADMIN_NOT_FOUND', '账号不存在', 404)
      return repo.setStatus(targetId, status)
    }
  }
}
