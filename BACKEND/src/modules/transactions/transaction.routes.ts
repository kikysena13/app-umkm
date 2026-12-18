import { Router } from 'express'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/prisma.js'
import { requireAuth, type AuthRequest } from '../../middlewares/auth.js'
import { AppError } from '../../middlewares/error-handler.js'
import { requireBusinessAccess } from '../../utils/access.js'

export const transactionRouter=Router()
transactionRouter.use(requireAuth)

type TransactionWithCategory = Prisma.TransactionGetPayload<{ include: { category: true } }>
function serializeTransaction(transaction: TransactionWithCategory) {
  return {
    id: String(transaction.id),
    description: transaction.description,
    amount: transaction.amount.toString(),
    transactionType: transaction.transactionType,
    paymentMethod: transaction.paymentMethod,
    referenceNumber: transaction.referenceNumber,
    transactionDate: transaction.transactionDate.toISOString().slice(0, 10),
    category: {
      id: String(transaction.category.id),
      name: transaction.category.name,
      transactionType: transaction.category.transactionType,
      icon: transaction.category.icon,
      colorHex: transaction.category.colorHex,
      isArchived: transaction.category.isArchived,
    },
  }
}

const bodySchema=z.object({
  categoryId:z.string().regex(/^\d+$/),
  transactionType:z.enum(['INCOME','EXPENSE']),
  amount:z.string().regex(/^\d+(\.\d{1,2})?$/).refine(v=>Number(v)>0,'Nominal harus lebih dari 0'),
  paymentMethod:z.enum(['CASH','BANK_TRANSFER','DEBIT_CARD','CREDIT_CARD','QRIS','EWALLET','OTHER']).default('CASH'),
  referenceNumber:z.string().max(100).optional(),
  description:z.string().trim().min(1).max(500),
  transactionDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

async function validateCategory(businessId:string,categoryId:string,type:'INCOME'|'EXPENSE'){
  const category=await prisma.category.findFirst({where:{id:BigInt(categoryId),businessId:BigInt(businessId),isArchived:false}})
  if(!category)throw new AppError(404,'Kategori tidak ditemukan atau tidak aktif','CATEGORY_NOT_FOUND')
  if(category.transactionType!==type)throw new AppError(400,'Jenis transaksi tidak cocok dengan kategori','CATEGORY_TYPE_MISMATCH')
  return category
}

transactionRouter.get('/',async(request:AuthRequest,response,next)=>{try{const q=z.object({businessId:z.string().regex(/^\d+$/),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(10),startDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),endDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),type:z.enum(['INCOME','EXPENSE']).optional(),categoryId:z.string().regex(/^\d+$/).optional(),search:z.string().trim().optional(),sortBy:z.enum(['transactionDate','amount','createdAt']).default('transactionDate'),sortOrder:z.enum(['asc','desc']).default('desc')}).parse(request.query);await requireBusinessAccess(request.userId!,q.businessId);const where={businessId:BigInt(q.businessId),deletedAt:null,...(q.type?{transactionType:q.type}:{}),...(q.categoryId?{categoryId:BigInt(q.categoryId)}:{}),...((q.startDate||q.endDate)?{transactionDate:{...(q.startDate?{gte:new Date(q.startDate)}:{}),...(q.endDate?{lte:new Date(q.endDate)}:{})}}:{}),...(q.search?{OR:[{description:{contains:q.search}},{referenceNumber:{contains:q.search}},{category:{name:{contains:q.search}}}]}:{})};const [items,total]=await prisma.$transaction([prisma.transaction.findMany({where,include:{category:true},skip:(q.page-1)*q.limit,take:q.limit,orderBy:[{[q.sortBy]:q.sortOrder},{id:'desc'}]}),prisma.transaction.count({where})]);response.json({success:true,message:'Daftar transaksi berhasil diambil',data:{items:items.map(serializeTransaction),pagination:{page:q.page,limit:q.limit,totalItems:total,totalPages:Math.ceil(total/q.limit)}}})}catch(error){next(error)}})
transactionRouter.post('/',async(request:AuthRequest,response,next)=>{try{const q=z.object({businessId:z.string().regex(/^\d+$/)}).parse(request.query);await requireBusinessAccess(request.userId!,q.businessId,['OWNER','ADMIN','CASHIER']);const body=bodySchema.parse(request.body);await validateCategory(q.businessId,body.categoryId,body.transactionType);const data:{businessId:bigint;categoryId:bigint;createdByUserId:bigint;transactionType:'INCOME'|'EXPENSE';amount:string;paymentMethod:'CASH'|'BANK_TRANSFER'|'DEBIT_CARD'|'CREDIT_CARD'|'QRIS'|'EWALLET'|'OTHER';description:string;transactionDate:Date;referenceNumber?:string}={businessId:BigInt(q.businessId),categoryId:BigInt(body.categoryId),createdByUserId:BigInt(request.userId!),transactionType:body.transactionType,amount:body.amount,paymentMethod:body.paymentMethod,description:body.description,transactionDate:new Date(body.transactionDate)};if(body.referenceNumber!==undefined)data.referenceNumber=body.referenceNumber;const transaction=await prisma.transaction.create({data});await prisma.auditLog.create({data:{businessId:BigInt(q.businessId),actorUserId:BigInt(request.userId!),entityType:'Transaction',entityId:transaction.id,action:'CREATE',newValues:body}});const result=await prisma.transaction.findUnique({where:{id:transaction.id},include:{category:true}});if(!result)throw new AppError(500,'Transaksi gagal dibaca setelah disimpan','TRANSACTION_READ_FAILED');response.status(201).json({success:true,message:'Transaksi berhasil dibuat',data:serializeTransaction(result)})}catch(error){next(error)}})
transactionRouter.patch('/:transactionId',async(request:AuthRequest,response,next)=>{try{const q=z.object({businessId:z.string().regex(/^\d+$/)}).parse(request.query);await requireBusinessAccess(request.userId!,q.businessId,['OWNER','ADMIN','CASHIER']);const body=bodySchema.partial().parse(request.body);const transactionId=String(request.params.transactionId??'');const old=await prisma.transaction.findFirst({where:{id:BigInt(transactionId),businessId:BigInt(q.businessId),deletedAt:null}});if(!old)throw new AppError(404,'Transaksi tidak ditemukan atau sudah dihapus','TRANSACTION_NOT_FOUND');const type=body.transactionType??old.transactionType;if(body.categoryId)await validateCategory(q.businessId,body.categoryId,type);const data:{categoryId?:bigint;transactionType?:'INCOME'|'EXPENSE';amount?:string;paymentMethod?:'CASH'|'BANK_TRANSFER'|'DEBIT_CARD'|'CREDIT_CARD'|'QRIS'|'EWALLET'|'OTHER';referenceNumber?:string|null;description?:string;transactionDate?:Date}={};if(body.categoryId!==undefined)data.categoryId=BigInt(body.categoryId);if(body.transactionType!==undefined)data.transactionType=body.transactionType;if(body.amount!==undefined)data.amount=body.amount;if(body.paymentMethod!==undefined)data.paymentMethod=body.paymentMethod;if(body.referenceNumber!==undefined)data.referenceNumber=body.referenceNumber;if(body.description!==undefined)data.description=body.description;if(body.transactionDate!==undefined)data.transactionDate=new Date(body.transactionDate);const updated=await prisma.transaction.update({where:{id:old.id},data,include:{category:true}});await prisma.auditLog.create({data:{businessId:BigInt(q.businessId),actorUserId:BigInt(request.userId!),entityType:'Transaction',entityId:old.id,action:'UPDATE',oldValues:{amount:old.amount.toString()},newValues:body}});response.json({success:true,message:'Transaksi berhasil diperbarui',data:serializeTransaction(updated)})}catch(error){next(error)}})
transactionRouter.delete('/:transactionId',async(request:AuthRequest,response,next)=>{try{const q=z.object({businessId:z.string().regex(/^\d+$/)}).parse(request.query);await requireBusinessAccess(request.userId!,q.businessId,['OWNER','ADMIN','CASHIER']);const transactionId=String(request.params.transactionId??'');const transaction=await prisma.transaction.findFirst({where:{id:BigInt(transactionId),businessId:BigInt(q.businessId),deletedAt:null}});if(!transaction)throw new AppError(404,'Transaksi tidak ditemukan atau sudah dihapus','TRANSACTION_NOT_FOUND');await prisma.transaction.update({where:{id:transaction.id},data:{deletedAt:new Date(),deletedByUserId:BigInt(request.userId!)}});await prisma.auditLog.create({data:{businessId:BigInt(q.businessId),actorUserId:BigInt(request.userId!),entityType:'Transaction',entityId:transaction.id,action:'DELETE'}});response.json({success:true,message:'Transaksi berhasil dihapus',data:{id:String(transaction.id),deleted:true}})}catch(error){next(error)}})
