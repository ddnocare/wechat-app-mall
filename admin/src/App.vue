<template>
  <el-container v-if="route.path !== '/login'">
    <el-aside width="200px">
      <el-menu router :default-active="route.path">
        <el-menu-item index="/categories">分类管理</el-menu-item>
        <el-menu-item index="/goods">商品管理</el-menu-item>
        <el-menu-item index="/config">商城配置</el-menu-item>
        <el-menu-item index="/admin-users">管理员</el-menu-item>
        <el-menu-item index="/audit-logs">审计日志</el-menu-item>
      </el-menu>
    </el-aside>
    <el-main><router-view /></el-main>
  </el-container>
  <router-view v-else />
</template>
<script setup lang="ts">
import { useRoute } from 'vue-router'
const route = useRoute()
</script>
