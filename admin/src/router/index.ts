import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import CategoryList from '../views/CategoryList.vue'
import GoodsList from '../views/GoodsList.vue'
import GoodsEdit from '../views/GoodsEdit.vue'
import Config from '../views/Config.vue'
import AdminUsers from '../views/AdminUsers.vue'
import AuditLogs from '../views/AuditLogs.vue'

export const hasAdminToken = () => Boolean(localStorage.getItem('admin_token'))

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: Login },
    { path: '/categories', component: CategoryList },
    { path: '/goods', component: GoodsList },
    { path: '/goods/new', component: GoodsEdit },
    { path: '/goods/:id', component: GoodsEdit, props: true },
    { path: '/config', component: Config },
    { path: '/admin-users', component: AdminUsers },
    { path: '/audit-logs', component: AuditLogs },
    { path: '/', redirect: '/categories' }
  ]
})

router.beforeEach((to, _from, next) => {
  if (to.path === '/login' || hasAdminToken()) {
    next()
    return
  }
  next('/login')
})
