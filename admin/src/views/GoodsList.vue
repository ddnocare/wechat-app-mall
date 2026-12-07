<template>
  <div>
    <h2>商品管理</h2>
    <el-button type="primary" @click="$router.push('/goods/new')">新增商品</el-button>
    <el-table :data="goods">
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="price" label="价格" />
      <el-table-column prop="stock" label="库存" />
      <el-table-column prop="status" label="状态" />
      <el-table-column label="操作">
        <template #default="{ row }">
          <el-button @click="$router.push(`/goods/${row.id}`)">编辑</el-button>
          <el-button @click="toggle(row)">{{ row.status === 'ON' ? '下架' : '上架' }}</el-button>
          <el-button type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiClient } from '../api/client'

const goods = ref<any[]>([])

async function load() {
  goods.value = (await apiClient.get('/admin/goods')).data.data
}

async function toggle(row: any) {
  await apiClient.put(`/admin/goods/${row.id}/status`, {
    status: row.status === 'ON' ? 'OFF' : 'ON'
  })
  await load()
}

async function remove(row: any) {
  await apiClient.delete(`/admin/goods/${row.id}`)
  await load()
}

onMounted(load)
</script>
