import { prisma } from '../../prisma.js'

export const auditService = {
  async log(actorType: string, actorId: number, action: string, target: string) {
    await prisma.auditLog.create({ data: { actorType, actorId, action, target } })
  },
  async list(page: number, pageSize: number) {
    const list = await prisma.auditLog.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' }
    })
    return { list, total: await prisma.auditLog.count() }
  }
}
