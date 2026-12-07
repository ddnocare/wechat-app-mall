<template>
  <div>
    <h2>管理员</h2>
    <el-form inline>
      <el-input v-model="username" placeholder="用户名" />
      <el-input v-model="password" type="password" placeholder="至少8位密码" />
      <el-button type="primary" @click="create">新增</el-button>
    </el-form>
    <el-table :data="users">
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="username" label="用户名" />
      <el-table-column prop="status" label="状态" />
      <el-table-column label="操作">
        <template #default="{ row }">
          <el-button @click="toggle(row)">{{ row.status === 'NORMAL' ? '禁用' : '启用' }}</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { apiClient } from '../api/client'

const users = ref<any[]>([])
const username = ref('')
const password = ref('')

async function load() {
  users.value = (await apiClient.get('/admin/admin-users')).data.data
}

async function create() {
  await apiClient.post('/admin/admin-users', {
    username: username.value,
    password: password.value
  })
  await load()
}

async function toggle(row: any) {
  await apiClient.put(`/admin/admin-users/${row.id}/status`, {
    status: row.status === 'NORMAL' ? 'DISABLED' : 'NORMAL'
  })
  await load()
}

onMounted(load)
</script>
