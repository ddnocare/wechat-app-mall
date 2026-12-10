<template>
  <el-form class="login" @submit.prevent="submit">
    <h2>家具商城管理端</h2>
    <el-input v-model="username" placeholder="用户名" />
    <el-input v-model="password" type="password" placeholder="密码" show-password />
    <el-button type="primary" @click="submit">登录</el-button>
  </el-form>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '../stores/auth'

const username = ref('admin')
const password = ref('')
const auth = useAuthStore()
const router = useRouter()

async function submit() {
  if (!username.value.trim() || !password.value) {
    ElMessage.warning('请输入账号和密码')
    return
  }
  try {
    await auth.login(username.value, password.value)
    await router.push('/categories')
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message ?? '登录失败，请稍后重试')
  }
}
</script>
<style scoped>
.login { width: 360px; margin: 120px auto; display: grid; gap: 16px; }
</style>
