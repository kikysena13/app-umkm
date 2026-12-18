import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '@prisma/client'
import { env } from './env.js'

declare global {
  var prisma: PrismaClient | undefined
}

function createAdapter() {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL wajib diisi sebelum Prisma Client dapat digunakan')
  }
  const url = new URL(env.DATABASE_URL)
  if (url.protocol !== 'mysql:') {
    throw new Error('DATABASE_URL harus menggunakan protokol mysql://')
  }
  const database = decodeURIComponent(url.pathname.replace(/^\/+/, ''))
  if (!database) {
    throw new Error('DATABASE_URL harus menyertakan nama database')
  }
  return new PrismaMariaDb({
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    connectionLimit: 5,
  })
}

export const prisma = globalThis.prisma ?? new PrismaClient({ adapter: createAdapter() })
if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma
