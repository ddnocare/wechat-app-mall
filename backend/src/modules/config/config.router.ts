import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAdmin } from '../../middleware/auth.js'
import { getMallConfig } from './config.service.js'

export const configRouter = Router()

configRouter.get('/config/mall', async (_req, res) => {
  res.json({ code: 0, message: 'ok', data: await getMallConfig({ findMany: () => prisma.mallConfig.findMany() }) })
})

configRouter.put('/admin/config/mall/:key', requireAdmin, async (req, res, next) => {
  try {
    const key = z.enum(['mallName', 'hotSearchWords', 'shareTitle']).parse(req.params.key)
    const value = z.string().min(1).parse(req.body.value)
    await prisma.mallConfig.upsert({ where: { key }, update: { value }, create: { key, value } })
    res.json({ code: 0, message: 'ok', data: { key, value } })
  } catch (err) { next(err) }
})
