import dotenv from 'dotenv'
import type { AppConfig } from './types.js'

dotenv.config()

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 3000),
    databaseUrl: process.env.DATABASE_URL ?? '',
    jwtSecret: process.env.JWT_SECRET ?? '',
    uploadDir: process.env.UPLOAD_DIR ?? './uploads',
    wxAppId: process.env.WX_APPID ?? '',
    wxAppSecret: process.env.WX_APPSECRET ?? ''
  }
}
