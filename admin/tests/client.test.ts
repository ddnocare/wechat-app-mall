import { describe, expect, it } from 'vitest'
import { apiClient } from '../src/api/client'

describe('apiClient', () => {
  it('sets bearer token from storage', async () => {
    localStorage.setItem('admin_token', 'abc')
    let authHeader: unknown
    apiClient.defaults.adapter = async config => {
      authHeader = config.headers.Authorization
      return { data: { code: 0 }, status: 200, statusText: 'OK', headers: {}, config }
    }
    await apiClient.get('/config/mall')
    expect(authHeader).toBe('Bearer abc')
  })
})
