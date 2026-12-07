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
import { useAuthStore } from '../stores/auth'

const username = ref('admin')
const password = ref('')
const auth = useAuthStore()
const router = useRouter()

async function submit() {
  await auth.login(username.value, password.value)
  await router.push('/categories')
}
</script>
<style scoped>
.login { width: 360px; margin: 120px auto; display: grid; gap: 16px; }
</style>
