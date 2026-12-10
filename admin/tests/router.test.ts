import { beforeEach, describe, expect, it } from 'vitest'
import { hasAdminToken, router } from '../src/router'

describe('admin router', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defines all admin routes', () => {
    const paths = router.getRoutes().map(route => route.path)
    expect(paths).toEqual(expect.arrayContaining([
      '/login', '/categories', '/goods', '/goods/new', '/goods/:id', '/config', '/admin-users', '/audit-logs'
    ]))
  })

  it('requires a token for admin pages', async () => {
    expect(hasAdminToken()).toBe(false)
    await router.push('/admin-users')
    expect(router.currentRoute.value.path).toBe('/login')

    localStorage.setItem('admin_token', 'test-token')
    await router.push('/admin-users')
    expect(router.currentRoute.value.path).toBe('/admin-users')
  })
})
