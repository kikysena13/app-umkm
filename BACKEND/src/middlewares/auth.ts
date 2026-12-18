import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from './error-handler.js'

export type AuthRequest = Request & { userId?: string }

export function requireAuth(request: AuthRequest, _response: Response, next: NextFunction) {
  const token = request.cookies?.token
  if (!token) throw new AppError(401, 'Anda harus masuk terlebih dahulu', 'UNAUTHENTICATED')
  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    if (typeof payload === 'string' || typeof payload.sub !== 'string') throw new Error()
    request.userId = payload.sub
    next()
  } catch {
    next(new AppError(401, 'Sesi tidak valid atau telah berakhir', 'UNAUTHENTICATED'))
  }
}
