<template>
  <div>
    <h2>分类管理</h2>
    <el-button type="primary" @click="openCreate">新增分类</el-button>
    <el-table :data="categories" style="margin-top: 16px">
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="level" label="层级" />
      <el-table-column prop="sort" label="排序" />
      <el-table-column prop="status" label="状态" />
      <el-table-column label="操作">
        <template #default="{ row }">
          <el-button @click="openEdit(row)">编辑</el-button>
          <el-button @click="toggle(row)">{{ row.status === 'ON' ? '下架' : '上架' }}</el-button>
          <el-button type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑分类' : '新增分类'" width="460px">
      <el-form label-width="90px">
        <el-form-item label="名称"><el-input v-model="draft.name" placeholder="请输入分类名称" /></el-form-item>
        <el-form-item label="层级">
          <el-select v-model="draft.level">
            <el-option label="一级" :value="1" />
            <el-option label="二级" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="draft.level === 2" label="上级分类">
          <el-select v-model="draft.parentId" placeholder="请选择上级分类">
            <el-option v-for="c in parents" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序"><el-input-number v-model="draft.sort" :min="0" /></el-form-item>
        <el-form-item label="图片"><el-input v-model="draft.pic" placeholder="/static/placeholder.svg（可留空）" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { apiClient } from '../api/client'

const categories = ref<any[]>([])
const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const draft = reactive({ name: '', level: 1, parentId: null as number | null, sort: 0, pic: '' })

const parents = computed(() => categories.value.filter(item => item.level === 1 && item.id !== editingId.value))

async function load() {
  categories.value = (await apiClient.get('/admin/categories')).data.data
}

function openCreate() {
  editingId.value = null
  Object.assign(draft, { name: '', level: 1, parentId: null, sort: 0, pic: '' })
  dialogVisible.value = true
}

function openEdit(row: any) {
  editingId.value = row.id
  Object.assign(draft, { name: row.name, level: row.level, parentId: row.parentId, sort: row.sort, pic: row.pic || '' })
  dialogVisible.value = true
}

async function submit() {
  if (!draft.name.trim()) { ElMessage.warning('请填写分类名称'); return }
  if (draft.level === 2 && !draft.parentId) { ElMessage.warning('请选择上级分类'); return }
  const payload = {
    parentId: draft.level === 2 ? draft.parentId : null,
    name: draft.name.trim(),
    level: draft.level,
    sort: draft.sort,
    pic: draft.pic || null,
    status: editingId.value ? (categories.value.find(c => c.id === editingId.value)?.status || 'OFF') : 'OFF'
  }
  if (editingId.value) await apiClient.put(`/admin/categories/${editingId.value}`, payload)
  else await apiClient.post('/admin/categories', payload)
  dialogVisible.value = false
  await load()
}

async function toggle(row: any) {
  await apiClient.put(`/admin/categories/${row.id}`, { ...row, status: row.status === 'ON' ? 'OFF' : 'ON' })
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
