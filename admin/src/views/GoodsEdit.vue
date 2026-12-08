<template>
  <el-form class="form" :model="form" label-width="100px">
    <h2>{{ id ? '编辑商品' : '新增商品' }}</h2>
    <el-form-item label="分类ID"><el-input-number v-model="form.categoryId" :min="1" /></el-form-item>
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

const propertiesJson = ref(JSON.stringify([
  { name: '尺寸', sort: 1, values: [{ name: '双人位', sort: 1 }] },
  { name: '材质', sort: 2, values: [{ name: '布艺', sort: 1 }] },
  { name: '颜色', sort: 3, values: [{ name: '米白', sort: 1 }] },
  { name: '风格', sort: 4, values: [{ name: '北欧', sort: 1 }] }
], null, 2))

async function uploadPic(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const formData = new FormData()
  formData.append('file', file)
  const res = await apiClient.post('/admin/upload', formData)
  form.value.pic = res.data.data.url
  form.value.picsJson = JSON.stringify([form.value.pic])
}

async function save() {
  const payload = { ...form.value, properties: JSON.parse(propertiesJson.value) }
  if (id.value) await apiClient.put(`/admin/goods/${id.value}`, payload)
  else await apiClient.post('/admin/goods', payload)
  await router.push('/goods')
}

onMounted(async () => {
  if (id.value) {
    const data = (await apiClient.get('/admin/goods')).data.data.find(
      (item: any) => String(item.id) === id.value
    )
    if (data) {
      form.value = { ...form.value, ...data }
      propertiesJson.value = JSON.stringify(data.properties ?? [], null, 2)
    }
  }
})
</script>
<style scoped>
.form { max-width: 720px; margin: 24px; }
</style>
