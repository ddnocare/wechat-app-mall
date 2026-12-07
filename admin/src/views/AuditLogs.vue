<template>
  <div>
    <h2>审计日志</h2>
    <el-table :data="logs">
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="actorType" label="操作者类型" />
      <el-table-column prop="actorId" label="操作者ID" />
      <el-table-column prop="action" label="动作" />
      <el-table-column prop="target" label="目标" />
      <el-table-column prop="createdAt" label="时间" />
    </el-table>
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { apiClient } from '../api/client'

const logs = ref<any[]>([])

async function load() {
  logs.value = (await apiClient.get('/admin/audit-logs')).data.data.list
}

onMounted(load)
</script>
