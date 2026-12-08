import { describe, expect, it, vi } from 'vitest'
import { apiClient, authRedirect } from '../src/api/client'

describe('apiClient', () => {
  it('clears the token on any 401 response', async () => {
    localStorage.setItem('admin_token', 'abc')
    const redirect = vi.spyOn(authRedirect, 'toLogin').mockImplementation(() => undefined)
    apiClient.defaults.adapter = async config => {
      const error: any = new Error('unauthorized')
      error.response = { status: 401, data: { code: 'E_UNAUTHORIZED', message: '请先登录' }, config }
      throw error
    }
    await expect(apiClient.get('/config/mall')).rejects.toMatchObject({ response: { status: 401 } })
    expect(localStorage.getItem('admin_token')).toBeNull()
    expect(redirect).toHaveBeenCalledTimes(1)
    redirect.mockRestore()
  })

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
