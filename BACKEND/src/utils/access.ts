import type { MemberRole } from '@prisma/client'
import { prisma } from '../config/prisma.js'
import { AppError } from '../middlewares/error-handler.js'

export async function requireBusinessAccess(userId: string, businessId: string, roles?: MemberRole[]) {
  const membership = await prisma.businessMember.findUnique({
    where: { userId_businessId: { userId: BigInt(userId), businessId: BigInt(businessId) } },
  })
  if (!membership) throw new AppError(403, 'Anda tidak memiliki akses ke usaha ini', 'BUSINESS_ACCESS_DENIED')
  if (roles && !roles.includes(membership.role)) throw new AppError(403, 'Peran Anda tidak memiliki izin untuk operasi ini', 'ROLE_DENIED')
  return membership
}
