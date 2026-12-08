import axios from 'axios'
import type { ApiErrorResponse } from '../../../backend/src/generated/openapi-types'

export const apiClient = axios.create({ baseURL: 'http://localhost:3000/api/v1' })

apiClient.interceptors.request.use(config => {
  const token = localStorage.getItem('admin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  response => response,
  error => {
    const body = error.response?.data as ApiErrorResponse | undefined
    if (body?.code === 'E_TOKEN_EXPIRED') {
      localStorage.removeItem('admin_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)
