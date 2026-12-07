<template>
  <div>
    <h2>分类管理</h2>
    <el-button type="primary" @click="createCategory">新增分类</el-button>
    <el-table :data="categories">
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="level" label="层级" />
      <el-table-column prop="status" label="状态" />
      <el-table-column label="操作">
        <template #default="{ row }">
          <el-button @click="toggle(row)">{{ row.status === 'ON' ? '下架' : '上架' }}</el-button>
          <el-button type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { apiClient } from '../api/client'

const categories = ref<any[]>([])

async function load() {
  categories.value = (await apiClient.get('/admin/categories')).data.data
}

async function createCategory() {
  await apiClient.post('/admin/categories', {
    parentId: null,
    name: '新分类',
    level: 1,
    sort: 99,
    pic: null,
    status: 'OFF'
  })
  await load()
}

async function toggle(row: any) {
  await apiClient.put(`/admin/categories/${row.id}`, {
    ...row,
    status: row.status === 'ON' ? 'OFF' : 'ON'
  })
  await load()
}

async function remove(row: any) {
  try {
    await apiClient.delete(`/admin/categories/${row.id}`)
    await load()
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message ?? '删除失败')
  }
}

onMounted(load)
</script>
