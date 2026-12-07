import { defineStore } from 'pinia'
import { apiClient } from '../api/client'

export const useAuthStore = defineStore('auth', {
  state: () => ({ token: localStorage.getItem('admin_token') ?? '' }),
  actions: {
    async login(username: string, password: string) {
      const { data } = await apiClient.post('/admin/auth/login', { username, password })
      this.token = data.data.token
      localStorage.setItem('admin_token', this.token)
    },
    logout() {
      this.token = ''
      localStorage.removeItem('admin_token')
    }
  }
})
