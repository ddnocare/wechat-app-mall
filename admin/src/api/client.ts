import axios from 'axios'
import type { ApiErrorResponse } from '../../../backend/src/generated/openapi-types'

export const apiClient = axios.create({ baseURL: 'http://localhost:3000/api/v1' })

export const authRedirect = {
  toLogin: () => window.location.assign('/login')
}

apiClient.interceptors.request.use(config => {
  const token = localStorage.getItem('admin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  response => response,
  error => {
    const body = error.response?.data as ApiErrorResponse | undefined
    if (body?.code === 'E_TOKEN_EXPIRED' || body?.code === 'E_UNAUTHORIZED' || error.response?.status === 401) {
      localStorage.removeItem('admin_token')
      authRedirect.toLogin()
    }
    return Promise.reject(error)
  }
)
