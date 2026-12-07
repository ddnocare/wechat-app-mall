import fs from 'node:fs'
import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { AppError } from '../../errors.js'
import { loadConfig } from '../../config.js'
import { requireAdmin } from '../../middleware/auth.js'

export const uploadRouter = Router()

const allowed = new Set(['image/jpeg', 'image/png', 'image/webp'])
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.resolve(loadConfig().uploadDir)
      fs.mkdirSync(dir, { recursive: true })
      cb(null, dir)
    },
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!allowed.has(file.mimetype)) cb(new AppError('E_UPLOAD_FAILED', '仅支持 jpg/png/webp', 400))
    else cb(null, true)
  }
})

uploadRouter.post('/admin/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) throw new AppError('E_UPLOAD_FAILED', '图片上传失败', 400)
  res.json({ code: 0, message: 'ok', data: { url: `/uploads/${req.file.filename}` } })
})
