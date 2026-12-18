import type { ErrorRequestHandler, RequestHandler } from 'express'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'

export class AppError extends Error {
  constructor(public status: number, message: string, public code = 'APP_ERROR') {
    super(message)
  }
}

export const notFoundHandler: RequestHandler = (request, response) => {
  response.status(404).json({ success: false, message: `Route ${request.method} ${request.path} tidak ditemukan` })
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof AppError) {
    response.status(error.status).json({ success: false, message: error.message, data: null, code: error.code })
    return
  }
  if (error instanceof ZodError) {
    response.status(400).json({
      success: false,
      message: 'Data yang dikirim belum valid',
      data: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
      code: 'VALIDATION_ERROR',
    })
    return
  }
  if (process.env.NODE_ENV !== 'production') console.error(error)
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(',').toLowerCase()
        : String(error.meta?.target ?? '').toLowerCase()
      if (target.includes('email')) {
        response.status(409).json({
          success: false,
          message: 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.',
          data: null,
          code: 'EMAIL_EXISTS',
        })
        return
      }
    }
    response.status(409).json({ success: false, message: 'Data bertentangan atau sudah digunakan', data: null, code: 'DATABASE_CONFLICT' })
    return
  }
  response.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' })
}
