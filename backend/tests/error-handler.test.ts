import express from 'express'
import multer from 'multer'
import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { errorHandler } from '../src/middleware/error-handler.js'

function makeApp() {
  const app = express()
  app.get('/zod', () => { z.object({ name: z.string() }).parse({ name: 1 }) })
  app.get('/multer', () => { throw new multer.MulterError('LIMIT_FILE_SIZE') })
  app.get('/prisma', () => {
    const err: any = new Error('unique constraint')
    err.code = 'P2002'
    throw err
  })
  app.get('/unknown', () => { throw new Error('boom') })
  app.use(errorHandler)
  return app
}

describe('error handler', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps zod validation errors to E_VALIDATION', async () => {
    const res = await request(makeApp()).get('/zod')
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_VALIDATION')
    expect(Array.isArray(res.body.details.issues)).toBe(true)
  })

  it('maps multer errors to E_UPLOAD_FAILED', async () => {
    const res = await request(makeApp()).get('/multer')
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_UPLOAD_FAILED')
  })

  it('maps prisma unique constraint errors to E_DB_DUPLICATE', async () => {
    const res = await request(makeApp()).get('/prisma')
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('E_DB_DUPLICATE')
  })

  it('logs unexpected errors as structured JSON', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const res = await request(makeApp()).get('/unknown')
    expect(res.status).toBe(500)
    expect(res.body.code).toBe('E_INTERNAL')
    expect(spy).toHaveBeenCalledTimes(1)
    const log = JSON.parse(spy.mock.calls[0][0] as string)
    expect(log).toMatchObject({ level: 'error', code: 'E_INTERNAL', message: 'boom' })
    expect(typeof log.timestamp).toBe('string')
  })
})
