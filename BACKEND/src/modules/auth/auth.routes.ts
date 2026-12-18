import { Router } from 'express'

export const authRouter = Router()

authRouter.post('/register', (_request, response) => response.status(501).json({ success: false, message: 'Registrasi belum diimplementasikan' }))
authRouter.post('/login', (_request, response) => response.status(501).json({ success: false, message: 'Login belum diimplementasikan' }))
authRouter.post('/logout', (_request, response) => response.status(204).send())
