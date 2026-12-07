import { describe, expect, it } from 'vitest'
import { router } from '../src/router'

describe('admin router', () => {
  it('defines all admin routes', () => {
    const paths = router.getRoutes().map(route => route.path)
    expect(paths).toEqual(expect.arrayContaining([
      '/login', '/categories', '/goods', '/goods/new', '/goods/:id', '/config', '/admin-users', '/audit-logs'
    ]))
  })
})
