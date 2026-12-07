import axios from 'axios'

export const apiClient = axios.create({ baseURL: 'http://localhost:3000/api/v1' })

apiClient.interceptors.request.use(config => {
  const token = localStorage.getItem('admin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.data?.code === 'E_TOKEN_EXPIRED') {
      localStorage.removeItem('admin_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)
