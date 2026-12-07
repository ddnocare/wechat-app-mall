import cors from 'cors'
import express from 'express'
import { errorHandler } from './middleware/error-handler.js'
import { authRouter } from './modules/auth/auth.router.js'

export function createApp() {
  const app = express()
  app.use(cors())
  app.use(express.json())
  app.use('/api/v1', authRouter)
  app.use(errorHandler)
  return app
}
