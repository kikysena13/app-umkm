import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { requireAuth, type AuthRequest } from '../../middlewares/auth.js'
import { AppError } from '../../middlewares/error-handler.js'

export const userRouter = Router()
userRouter.use(requireAuth)

userRouter.get('/me', async (request: AuthRequest, response, next) => {
  try { const user = await prisma.user.findUnique({ where:{id:BigInt(request.userId!)}, select:{id:true,name:true,email:true,avatarUrl:true} }); if(!user) throw new AppError(404,'Pengguna tidak ditemukan','USER_NOT_FOUND'); response.json({success:true,message:'Profil berhasil diambil',data:{...user,id:String(user.id)}}) } catch(error){next(error)}
})
userRouter.patch('/me', async (request: AuthRequest,response,next)=>{ try {
  const body=z.object({name:z.string().trim().min(2).optional(),avatarUrl:z.string().url().nullable().optional()}).parse(request.body)
  const data: { name?: string; avatarUrl?: string | null } = {}
  if (body.name !== undefined) data.name = body.name
  if (body.avatarUrl !== undefined) data.avatarUrl = body.avatarUrl
  const user=await prisma.user.update({where:{id:BigInt(request.userId!)},data,select:{id:true,name:true,email:true,avatarUrl:true}})
  response.json({success:true,message:'Profil berhasil diperbarui',data:{...user,id:String(user.id)}})
}catch(error){next(error)}})
userRouter.patch('/me/password', async (request:AuthRequest,response,next)=>{try{const body=z.object({currentPassword:z.string().min(1),newPassword:z.string().min(8)}).parse(request.body);const user=await prisma.user.findUnique({where:{id:BigInt(request.userId!)}});if(!user||!(await bcrypt.compare(body.currentPassword,user.passwordHash)))throw new AppError(400,'Password saat ini tidak sesuai','INVALID_PASSWORD');await prisma.user.update({where:{id:user.id},data:{passwordHash:await bcrypt.hash(body.newPassword,12)}});response.clearCookie('token');response.json({success:true,message:'Password berhasil diganti. Silakan masuk kembali.',data:null})}catch(error){next(error)}})
