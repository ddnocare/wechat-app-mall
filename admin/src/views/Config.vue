<template>
  <div class="config-page">
    <h2>商城配置</h2>
    <el-alert type="info" :closable="false" show-icon
      title="这里的修改会同步到小程序端；JSON 类配置请用合法 JSON 填写。" />
    <el-tabs v-model="activeGroup" class="groups">
      <el-tab-pane v-for="group in groups" :key="group" :label="group" :name="group">
        <el-form label-width="180px" class="form">
          <el-form-item v-for="def in byGroup(group)" :key="def.key" :label="def.label">
            <el-switch v-if="def.type === 'switch'" v-model="values[def.key]" />
            <el-input-number v-else-if="def.type === 'number'" v-model="values[def.key]" :min="0" />
            <el-select v-else-if="def.type === 'select'" v-model="values[def.key]" style="width: 260px">
              <el-option v-for="opt in def.options || []" :key="opt.value" :label="opt.label" :value="opt.value" />
            </el-select>
            <el-input v-else-if="def.type === 'textarea'" v-model="values[def.key]" type="textarea" :rows="4" />
            <el-input v-else-if="def.type === 'json'" v-model="jsonText[def.key]" type="textarea" :rows="8"
              class="json-input" :class="{ invalid: !isJsonValid(def.key) }" />
            <el-input v-else v-model="values[def.key]" />
            <div v-if="def.hint" class="hint">{{ def.hint }}</div>
          </el-form-item>
        </el-form>
      </el-tab-pane>
    </el-tabs>
    <div class="actions">
      <el-button type="primary" :loading="saving" @click="save">保存全部配置</el-button>
      <el-button @click="load">重新加载</el-button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { apiClient } from '../api/client'

interface ConfigDefinition {
  key: string
  label: string
  group: string
  type: string
  options?: Array<{ label: string; value: string }>
  hint?: string
}

const definitions = ref<ConfigDefinition[]>([])
const values = reactive<Record<string, any>>({})
const jsonText = reactive<Record<string, string>>({})
const activeGroup = ref('')
const saving = ref(false)

const groups = computed(() => [...new Set(definitions.value.map(item => item.group))])
function byGroup(group: string) { return definitions.value.filter(item => item.group === group) }
function isJsonValid(key: string) {
  try { JSON.parse(jsonText[key] || 'null'); return true } catch { return false }
}

async function load() {
  const defs = (await apiClient.get('/admin/config/definitions')).data.data as ConfigDefinition[]
  const config = (await apiClient.get('/config/mall')).data.data as Record<string, any>
  definitions.value = defs
  for (const def of defs) {
    if (def.type === 'json') jsonText[def.key] = JSON.stringify(config[def.key] ?? null, null, 2)
    else values[def.key] = config[def.key]
  }
  if (!groups.value.includes(activeGroup.value)) activeGroup.value = groups.value[0] || ''
}

async function save() {
  const payload: Record<string, any> = {}
  for (const def of definitions.value) {
    if (def.type === 'json') {
      try { payload[def.key] = JSON.parse(jsonText[def.key]) }
      catch { ElMessage.error(`${def.label} 不是合法 JSON`); return }
    } else payload[def.key] = values[def.key]
  }
  saving.value = true
  try {
    await apiClient.post('/admin/config/mall/batch', payload)
    ElMessage.success('配置已保存，小程序端下次启动生效')
  } finally { saving.value = false }
}

onMounted(load)
</script>
<style scoped>
.config-page { max-width: 900px; margin: 24px; }
.groups { margin-top: 16px; }
.form { max-width: 720px; }
.hint { font-size: 12px; color: #909399; line-height: 1.4; }
.json-input.invalid :deep(textarea) { border-color: #f56c6c; }
.actions { margin-top: 16px; }
</style>
