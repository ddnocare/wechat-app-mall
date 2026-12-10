import dotenv from 'dotenv'
import { AppError } from './errors.js'
import type { AppConfig } from './types.js'

dotenv.config()

const WEAK_JWT_SECRETS = new Set([
  '',
  'secret',
  'changeme',
  'replace-with-a-long-random-string'
])

export function loadConfig(): AppConfig {
  const jwtSecret = process.env.JWT_SECRET ?? ''
  if (WEAK_JWT_SECRETS.has(jwtSecret) || jwtSecret.length < 16) {
    throw new AppError('E_CONFIG_INVALID', 'JWT_SECRET 必须是至少 16 位的随机字符串，且不能是示例值', 500)
  }
  const port = Number(process.env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new AppError('E_CONFIG_INVALID', 'PORT 必须是 1-65535 之间的整数', 500)
  }
  return {
    port,
    databaseUrl: process.env.DATABASE_URL ?? '',
    jwtSecret,
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    uploadDir: process.env.UPLOAD_DIR ?? './uploads',
    wxAppId: process.env.WX_APPID ?? '',
    wxAppSecret: process.env.WX_APPSECRET ?? ''
  }
}
