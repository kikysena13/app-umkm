import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { requireAuth, type AuthRequest } from '../../middlewares/auth.js'
import { AppError } from '../../middlewares/error-handler.js'
import { requireBusinessAccess } from '../../utils/access.js'

export const businessRouter = Router()
businessRouter.use(requireAuth)

businessRouter.get('/', async (request: AuthRequest, response, next) => {
  try {
    const memberships = await prisma.businessMember.findMany({ where: { userId: BigInt(request.userId!) }, include: { business: true }, orderBy: { joinedAt: 'asc' } })
    response.json({ success: true, message: 'Daftar usaha berhasil diambil', data: memberships.map((member) => ({ ...member.business, id: String(member.business.id), role: member.role })) })
  } catch (error) { next(error) }
})

businessRouter.post('/', async (request: AuthRequest, response, next) => {
  try {
    const body = z.object({ name: z.string().trim().min(2), businessType: z.string().optional(), description: z.string().optional() }).parse(request.body)
    const data: { name: string; businessType?: string; description?: string } = { name: body.name }
    if (body.businessType !== undefined) data.businessType = body.businessType
    if (body.description !== undefined) data.description = body.description
    const result = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({ data })
      await tx.businessMember.create({ data: { businessId: business.id, userId: BigInt(request.userId!), role: 'OWNER' } })
      return business
    })
    response.status(201).json({ success: true, message: 'Usaha berhasil dibuat', data: { ...result, id: String(result.id) } })
  } catch (error) { next(error) }
})

businessRouter.post('/invitations/accept', async (request: AuthRequest, response, next) => {
  try {
    const body = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/i) }).parse(request.body)
    const user = await prisma.user.findUnique({ where: { id: BigInt(request.userId!) }, select: { id: true, email: true, isActive: true } })
    if (!user || !user.isActive) throw new AppError(401, 'Sesi pengguna tidak valid', 'INVALID_SESSION')

    const result = await prisma.$transaction(async (tx) => {
      const invitation = await tx.businessInvitation.findUnique({ where: { token: body.token } })
      if (!invitation || invitation.acceptedAt || invitation.revokedAt || invitation.expiresAt <= new Date()) {
        throw new AppError(410, 'Undangan tidak tersedia atau sudah kedaluwarsa', 'INVITATION_UNAVAILABLE')
      }
      if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
        throw new AppError(403, 'Masuk menggunakan alamat email yang menerima undangan', 'INVITATION_EMAIL_MISMATCH')
      }
      const existingMember = await tx.businessMember.findUnique({
        where: { userId_businessId: { userId: user.id, businessId: invitation.businessId } },
      })
      if (existingMember) throw new AppError(409, 'Anda sudah menjadi anggota usaha ini', 'ALREADY_BUSINESS_MEMBER')

      const member = await tx.businessMember.create({
        data: { userId: user.id, businessId: invitation.businessId, role: invitation.role },
      })
      await tx.businessInvitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } })
      return { businessId: String(invitation.businessId), role: member.role }
    })

    const business = await prisma.business.findUnique({ where: { id: BigInt(result.businessId) }, select: { id: true, name: true } })
    if (!business) throw new AppError(404, 'Usaha tidak ditemukan', 'BUSINESS_NOT_FOUND')
    response.json({ success: true, message: 'Undangan berhasil diterima', data: { business: { id: String(business.id), name: business.name }, role: result.role } })
  } catch (error) { next(error) }
})

businessRouter.get('/:businessId', async (request: AuthRequest, response, next) => {
  try {
    const businessId = String(request.params.businessId ?? '')
    await requireBusinessAccess(request.userId!, businessId)
    const business = await prisma.business.findUnique({ where: { id: BigInt(businessId) } })
    if (!business) throw new AppError(404, 'Usaha tidak ditemukan', 'BUSINESS_NOT_FOUND')
    response.json({ success: true, message: 'Usaha berhasil diambil', data: { ...business, id: String(business.id) } })
  } catch (error) { next(error) }
})

businessRouter.patch('/:businessId', async (request: AuthRequest, response, next) => {
  try {
    const businessId = String(request.params.businessId ?? '')
    await requireBusinessAccess(request.userId!, businessId, ['OWNER', 'ADMIN'])
    const body = z.object({ name: z.string().trim().min(2).optional(), businessType: z.string().nullable().optional(), description: z.string().nullable().optional() }).parse(request.body)
    const data: { name?: string; businessType?: string | null; description?: string | null } = {}
    if (body.name !== undefined) data.name = body.name
    if (body.businessType !== undefined) data.businessType = body.businessType
    if (body.description !== undefined) data.description = body.description
    const business = await prisma.business.update({ where: { id: BigInt(businessId) }, data })
    response.json({ success: true, message: 'Usaha berhasil diperbarui', data: { ...business, id: String(business.id) } })
  } catch (error) { next(error) }
})

businessRouter.get('/:businessId/members', async (request: AuthRequest, response, next) => {
  try {
    const businessId = String(request.params.businessId ?? '')
    await requireBusinessAccess(request.userId!, businessId)
    const members = await prisma.businessMember.findMany({ where: { businessId: BigInt(businessId) }, include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } }, orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }] })
    response.json({ success: true, message: 'Daftar anggota berhasil diambil', data: members.map((member) => ({ id: String(member.id), role: member.role, joinedAt: member.joinedAt, user: { ...member.user, id: String(member.user.id) } })) })
  } catch (error) { next(error) }
})

businessRouter.post('/:businessId/invitations', async (request: AuthRequest, response, next) => {
  try {
    const businessId = String(request.params.businessId ?? '')
    await requireBusinessAccess(request.userId!, businessId, ['OWNER', 'ADMIN'])
    const body = z.object({ email: z.string().email(), role: z.enum(['ADMIN', 'CASHIER', 'STAFF']).default('STAFF') }).parse(request.body)
    const token = randomUUID().replaceAll('-', '')
    const invitation = await prisma.businessInvitation.create({ data: { businessId: BigInt(businessId), email: body.email, role: body.role, token, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), invitedByUserId: BigInt(request.userId!) } })
    response.status(201).json({ success: true, message: 'Undangan berhasil dibuat', data: { id: String(invitation.id), email: invitation.email, role: invitation.role, token: invitation.token } })
  } catch (error) { next(error) }
})

businessRouter.patch('/:businessId/members/:memberId', async (request: AuthRequest, response, next) => {
  try {
    const businessId = String(request.params.businessId ?? '')
    const memberId = String(request.params.memberId ?? '')
    await requireBusinessAccess(request.userId!, businessId, ['OWNER', 'ADMIN'])
    const body = z.object({ role: z.enum(['OWNER', 'ADMIN', 'CASHIER', 'STAFF']) }).parse(request.body)
    const member = await prisma.businessMember.findFirst({ where: { id: BigInt(memberId), businessId: BigInt(businessId) } })
    if (!member) throw new AppError(404, 'Anggota tidak ditemukan', 'MEMBER_NOT_FOUND')
    if (member.role === 'OWNER' && body.role !== 'OWNER' && request.userId !== String(member.userId)) throw new AppError(403, 'Owner tidak dapat diturunkan oleh member lain', 'OWNER_PROTECTED')
    await prisma.businessMember.update({ where: { id: member.id }, data: { role: body.role } })
    response.json({ success: true, message: 'Peran anggota berhasil diperbarui', data: { id: String(member.id), role: body.role } })
  } catch (error) { next(error) }
})
