<template>
  <el-form class="form" :model="form" label-width="100px">
    <h2>{{ id ? '编辑商品' : '新增商品' }}</h2>
    <el-form-item label="分类">
      <el-select v-model="form.categoryId" style="width: 260px">
        <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
      </el-select>
    </el-form-item>
    <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
    <el-form-item label="卖点"><el-input v-model="form.characteristic" /></el-form-item>
    <el-form-item label="主图">
      <input type="file" accept="image/jpeg,image/png,image/webp" @change="uploadPic" />
      <el-image v-if="form.pic" :src="form.pic" style="width: 120px; height: 120px; margin-left: 12px" fit="cover" />
    </el-form-item>
    <el-form-item label="价格"><el-input-number v-model="form.price" :min="0.01" :precision="2" /></el-form-item>
    <el-form-item label="库存"><el-input-number v-model="form.stock" :min="0" /></el-form-item>
    <el-form-item label="状态">
      <el-select v-model="form.status">
        <el-option label="草稿" value="DRAFT" />
        <el-option label="上架" value="ON" />
        <el-option label="下架" value="OFF" />
      </el-select>
    </el-form-item>
    <el-form-item label="规格">
      <el-input v-model="propertiesJson" type="textarea" rows="6" />
    </el-form-item>
    <el-button type="primary" @click="save">保存</el-button>
  </el-form>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { apiClient } from '../api/client'

const route = useRoute()
const router = useRouter()
const id = computed(() => route.params.id as string | undefined)

const form = ref({
  categoryId: 1,
  name: '',
  characteristic: '',
  price: 199,
  stock: 20,
  status: 'DRAFT',
  pic: '/static/placeholder.svg',
  picsJson: '[]',
  originalPrice: null,
  extJson: null
})

const categories = ref<Array<{ id: number; name: string }>>([])
const propertiesJson = ref('[]')

async function uploadPic(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const formData = new FormData()
  formData.append('file', file)
  try {
    const res = await apiClient.post('/admin/upload', formData)
    form.value.pic = res.data.data.url
    form.value.picsJson = JSON.stringify([form.value.pic])
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message ?? '图片上传失败')
  }
}

async function save() {
  if (!form.value.name.trim()) {
    ElMessage.warning('请填写商品名称')
    return
  }
  let properties: unknown
  try {
    properties = JSON.parse(propertiesJson.value)
    if (!Array.isArray(properties)) throw new Error('规格必须是数组')
  } catch {
    ElMessage.error('规格配置不是合法 JSON 数组')
    return
  }
  try {
    const payload = { ...form.value, properties }
    if (id.value) await apiClient.put(`/admin/goods/${id.value}`, payload)
    else await apiClient.post('/admin/goods', payload)
    await router.push('/goods')
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message ?? '保存失败')
  }
}

onMounted(async () => {
  try {
    categories.value = (await apiClient.get('/admin/categories')).data.data
    const config = (await apiClient.get('/config/mall')).data.data
    if (categories.value.length && !id.value) form.value.categoryId = categories.value[0].id
    if (!id.value && config.propertyDict) propertiesJson.value = JSON.stringify(config.propertyDict, null, 2)
    if (id.value) {
      const data = (await apiClient.get('/admin/goods')).data.data.find(
        (item: any) => String(item.id) === id.value
      )
      if (data) {
        form.value = { ...form.value, ...data }
        propertiesJson.value = JSON.stringify(data.properties ?? [], null, 2)
      }
    }
  } catch {
    ElMessage.error('加载商品数据失败')
  }
})
</script>
<style scoped>
.form { max-width: 720px; margin: 24px; }
</style>
