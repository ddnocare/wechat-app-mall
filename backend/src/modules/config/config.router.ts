import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAdmin } from '../../middleware/auth.js'
import { asyncHandler } from '../../middleware/async-handler.js'
import { getMallConfig, getConfigDefinition, getConfigDefinitions } from './config.service.js'
import { serializeConfigValue } from './config.definitions.js'
import { auditService } from '../audit/audit.service.js'

export const configRouter = Router()

configRouter.get('/config/mall', asyncHandler(async (_req, res) => {
  res.json({ code: 0, message: 'ok', data: await getMallConfig({ findMany: () => prisma.mallConfig.findMany() }) })
}))

configRouter.get('/admin/config/definitions', requireAdmin, (_req, res) => {
  res.json({ code: 0, message: 'ok', data: getConfigDefinitions() })
})

configRouter.put('/admin/config/mall/:key', requireAdmin, async (req, res, next) => {
  try {
    const key = z.string().min(1).parse(req.params.key)
    const def = getConfigDefinition(key)
    if (!def) {
      res.status(400).json({ code: 'E_CONFIG_KEY_UNKNOWN', message: '未知配置项' })
      return
    }
    const value = serializeConfigValue(def, req.body.value)
    await prisma.mallConfig.upsert({ where: { key }, update: { value }, create: { key, value } })
    await auditService.log('ADMIN', req.user!.sub, 'config.update', key)
    res.json({ code: 0, message: 'ok', data: { key, value: req.body.value } })
  } catch (err) { next(err) }
})

configRouter.post('/admin/config/mall/batch', requireAdmin, async (req, res, next) => {
  try {
    const entries = z.record(z.unknown()).parse(req.body)
    const prepared: Array<{ key: string; value: string }> = []
    for (const [key, value] of Object.entries(entries)) {
      const def = getConfigDefinition(key)
      if (!def) {
        res.status(400).json({ code: 'E_CONFIG_KEY_UNKNOWN', message: `未知配置项：${key}` })
        return
      }
      prepared.push({ key, value: serializeConfigValue(def, value) })
    }
    await prisma.$transaction(prepared.map(item =>
      prisma.mallConfig.upsert({ where: { key: item.key }, update: { value: item.value }, create: item })
    ))
    await auditService.log('ADMIN', req.user!.sub, 'config.batch_update', `${prepared.length} items`)
    res.json({ code: 0, message: 'ok', data: { saved: prepared.length } })
  } catch (err) { next(err) }
})
