import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { Response } from 'express'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { prisma } from '../../config/prisma.js'
import { requireAuth, type AuthRequest } from '../../middlewares/auth.js'
import { AppError } from '../../middlewares/error-handler.js'

export const authRouter = Router()

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
})

function setTokenCookie(response: Response, token: string) {
  response.cookie('token', token, { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 })
}

authRouter.post('/register', async (request, response, next) => {
  try {
    const body = z.object({ name: z.string().trim().min(2,'Nama minimal 2 karakter'), ...credentialsSchema.shape }).parse(request.body)
    const existing = await prisma.user.findUnique({ where: { email: body.email } })
    if (existing) throw new AppError(409, 'Email sudah terdaftar', 'EMAIL_EXISTS')
    const user = await prisma.user.create({ data: { name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 12) } })
    const token = jwt.sign({ sub: String(user.id) }, env.JWT_SECRET, { expiresIn: '7d' })
    setTokenCookie(response, token)
    response.status(201).json({ success: true, message: 'Pendaftaran berhasil', data: { id: String(user.id), name: user.name, email: user.email } })
  } catch (error) { next(error) }
})

authRouter.post('/login', async (request, response, next) => {
  try {
    const body = credentialsSchema.parse(request.body)
    const user = await prisma.user.findUnique({ where: { email: body.email } })
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash)) || !user.isActive) throw new AppError(401, 'Email atau kata sandi tidak sesuai', 'INVALID_CREDENTIALS')
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    const token = jwt.sign({ sub: String(user.id) }, env.JWT_SECRET, { expiresIn: '7d' })
    setTokenCookie(response, token)
    response.json({ success: true, message: 'Masuk berhasil', data: { id: String(user.id), name: user.name, email: user.email } })
  } catch (error) { next(error) }
})

authRouter.post('/logout', (_request, response) => {
  response.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production' })
  response.json({ success: true, message: 'Anda telah keluar', data: null })
})

authRouter.get('/me', requireAuth, async (request: AuthRequest, response, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: BigInt(request.userId!) }, select: { id: true, name: true, email: true, avatarUrl: true, isActive: true } })
    if (!user) throw new AppError(404, 'Pengguna tidak ditemukan', 'USER_NOT_FOUND')
    response.json({ success: true, message: 'Data pengguna berhasil diambil', data: { ...user, id: String(user.id) } })
  } catch (error) { next(error) }
})
