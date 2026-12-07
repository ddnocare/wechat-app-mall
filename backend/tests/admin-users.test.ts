import { describe, expect, it } from 'vitest'
import { createAdminUserService } from '../src/modules/admin-users/admin-users.service'

const repo = {
  list: async () => [{ id: 1, username: 'admin', status: 'NORMAL' }],
  create: async (username: string, passwordHash: string) => ({ id: 2, username, passwordHash, status: 'NORMAL' }),
  find: async (id: number) => ({ id, username: 'admin', status: 'NORMAL' }),
  setStatus: async (id: number, status: string) => ({ id, status }),
  hash: async (value: string) => `hashed:${value}`
}

describe('admin user service', () => {
  it('hashes passwords on create', async () => {
    const created = await createAdminUserService(repo).create('manager', 'secret')
    expect(created.passwordHash).toBe('hashed:secret')
  })

  it('refuses disabling self', async () => {
    await expect(createAdminUserService(repo).setStatus(1, 1, 'DISABLED')).rejects.toMatchObject({ code: 'E_ADMIN_FORBIDDEN' })
  })
})
