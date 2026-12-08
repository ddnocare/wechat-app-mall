import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8')

describe('admin pages', () => {
  it('covers full category CRUD', () => {
    const js = read('src/views/CategoryList.vue')
    expect(js).toContain("apiClient.get('/admin/categories')")
    expect(js).toContain("apiClient.post('/admin/categories'")
    expect(js).toContain('apiClient.put(`/admin/categories/')
    expect(js).toContain('apiClient.delete(`/admin/categories/')
  })

  it('covers goods CRUD, status changes and upload', () => {
    const list = read('src/views/GoodsList.vue')
    const edit = read('src/views/GoodsEdit.vue')
    expect(list).toContain('/admin/goods')
    expect(list).toContain('/admin/goods/${row.id}/status')
    expect(edit).toContain("apiClient.post('/admin/goods'")
    expect(edit).toContain('apiClient.put(`/admin/goods/')
    expect(edit).toContain("apiClient.post('/admin/upload'")
  })

  it('covers config, admin users and audit logs', () => {
    expect(read('src/views/Config.vue')).toContain("apiClient.get('/config/mall')")
    expect(read('src/views/AdminUsers.vue')).toContain("apiClient.get('/admin/admin-users')")
    expect(read('src/views/AuditLogs.vue')).toContain("apiClient.get('/admin/audit-logs')")
  })

  it('registers every admin page route', () => {
    const router = read('src/router/index.ts')
    for (const path of ['/login', '/categories', '/goods', '/config', '/admin-users', '/audit-logs']) {
      expect(router).toContain(`path: '${path}'`)
    }
  })
})
