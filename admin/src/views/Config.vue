<template>
  <el-form class="form" label-width="120px">
    <h2>商城配置</h2>
    <el-form-item label="商城名"><el-input v-model="mallName" /></el-form-item>
    <el-form-item label="热搜词"><el-input v-model="hotSearchWords" /></el-form-item>
    <el-form-item label="分享标题"><el-input v-model="shareTitle" /></el-form-item>
    <el-button type="primary" @click="save">保存</el-button>
  </el-form>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { apiClient } from '../api/client'

const mallName = ref('')
const hotSearchWords = ref('')
const shareTitle = ref('')

async function load() {
  const data = (await apiClient.get('/config/mall')).data.data
  mallName.value = data.mallName
  hotSearchWords.value = data.hotSearchWords
  shareTitle.value = data.shareTitle
}

async function save() {
  await apiClient.put('/admin/config/mall/mallName', { value: mallName.value })
  await apiClient.put('/admin/config/mall/hotSearchWords', { value: hotSearchWords.value })
  await apiClient.put('/admin/config/mall/shareTitle', { value: shareTitle.value })
}

onMounted(load)
</script>
<style scoped>
.form { max-width: 640px; margin: 24px; }
</style>
