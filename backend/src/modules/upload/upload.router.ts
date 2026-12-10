import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { AppError } from '../../errors.js'
import { loadConfig } from '../../config.js'
import { requireAdmin } from '../../middleware/auth.js'
import { auditService } from '../audit/audit.service.js'

export const uploadRouter = Router()

const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp'])

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function hasImageMagic(buffer: Buffer): boolean {
  if (buffer.length >= PNG_MAGIC.length && buffer.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) return true
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return true
  return false
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.resolve(loadConfig().uploadDir)
      fs.mkdirSync(dir, { recursive: true })
      cb(null, dir)
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase()
      cb(null, `${crypto.randomBytes(16).toString('hex')}${ext}`)
    }
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    if (!allowedExtensions.has(ext)) {
      cb(new AppError('E_UPLOAD_FAILED', '仅支持 jpg/png/webp', 400))
      return
    }
    cb(null, true)
  }
})

uploadRouter.post('/admin/upload', requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) throw new AppError('E_UPLOAD_FAILED', '图片上传失败', 400)
    const content = fs.readFileSync(req.file.path)
    if (!hasImageMagic(content)) {
      fs.unlinkSync(req.file.path)
      throw new AppError('E_UPLOAD_FAILED', '文件内容不是有效图片', 400)
    }
    await auditService.log('ADMIN', req.user!.sub, 'upload.image', req.file.filename)
    res.json({ code: 0, message: 'ok', data: { url: `/uploads/${req.file.filename}` } })
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path)
    next(err)
  }
})
