import { PrismaClient } from '@prisma/client'
import { PrismaD1 } from '@prisma/adapter-d1'
import { getCloudflareContext } from '@opennextjs/cloudflare'

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
  d1Clients?: WeakMap<D1Database, PrismaClient>
}

function createLocalClient() {
  const log: ('error' | 'warn')[] =
    process.env.NODE_ENV === 'production' ? ['error'] : ['error', 'warn']
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return new PrismaClient({
      datasources: { db: { url: 'file:../db/custom.db' } },
      log,
    })
  }
  return new PrismaClient({ log })
}

function getClient() {
  if (process.env.NODE_ENV === 'test' || process.env.NEXT_PHASE === 'phase-production-build') {
    globalForPrisma.prisma ??= createLocalClient()
    return globalForPrisma.prisma
  }

  const { DB } = getCloudflareContext().env
  if (!DB) throw new Error('Cloudflare D1 binding "DB" is not configured')

  globalForPrisma.d1Clients ??= new WeakMap()
  let client = globalForPrisma.d1Clients.get(DB)
  if (!client) {
    client = new PrismaClient({
      adapter: new PrismaD1(DB),
      log: process.env.NODE_ENV === 'production' ? ['error'] : ['error', 'warn'],
    })
    globalForPrisma.d1Clients.set(DB, client)
  }

  return client
}

export const db = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getClient()
    const value = Reflect.get(client, property, client)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
