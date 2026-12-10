import { z } from 'zod'

export const idSchema = z.coerce.number().int().positive().max(2147483647)

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20)
})

export function parseId(value: unknown): number {
  return idSchema.parse(value)
}
