import path from 'node:path'
import cors from 'cors'
import express from 'express'
import { loadConfig } from './config.js'
import { errorHandler } from './middleware/error-handler.js'
import { authRouter } from './modules/auth/auth.router.js'
import { catalogRouter } from './modules/catalog/catalog.router.js'
import { categoriesRouter } from './modules/categories/categories.router.js'
import { goodsRouter } from './modules/goods/goods.router.js'
import { uploadRouter } from './modules/upload/upload.router.js'
import { ordersRouter } from './modules/orders/orders.router.js'
import { configRouter } from './modules/config/config.router.js'
import { adminUsersRouter } from './modules/admin-users/admin-users.router.js'
import { auditRouter } from './modules/audit/audit.router.js'

export function createApp() {
  const app = express()
  const allowedOrigins = loadConfig().corsOrigin.split(',').map(origin => origin.trim()).filter(Boolean)
  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true)
      else callback(null, false)
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }))
  app.use(express.json())
  app.use('/api/v1', authRouter)
  app.use('/api/v1', catalogRouter)
  app.use('/api/v1', categoriesRouter)
  app.use('/api/v1', goodsRouter)
  app.use('/api/v1', uploadRouter)
  app.use('/api/v1', ordersRouter)
  app.use('/api/v1', configRouter)
  app.use('/api/v1', adminUsersRouter)
  app.use('/api/v1', auditRouter)
  app.use('/uploads', express.static(path.resolve(loadConfig().uploadDir), {
    setHeaders: res => {
      res.setHeader('X-Content-Type-Options', 'nosniff')
    }
  }))
  app.use(errorHandler)
  return app
}
