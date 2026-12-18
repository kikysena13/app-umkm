import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { budgetRouter } from './modules/budgets/budget.routes.js'
import { businessRouter } from './modules/businesses/business.routes.js'
import { categoryRouter } from './modules/categories/category.routes.js'
import { reportRouter } from './modules/reports/report.routes.js'
import { transactionRouter } from './modules/transactions/transaction.routes.js'
import { userRouter } from './modules/users/user.routes.js'

export const app = express()

app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin) {
      callback(null, true)
      return
    }

    try {
      const requestUrl = new URL(origin)
      const allowed = origin === env.FRONTEND_URL ||
        (env.NODE_ENV === 'development' &&
          (requestUrl.hostname === 'localhost' ||
            requestUrl.hostname === '127.0.0.1' ||
            requestUrl.hostname.endsWith('.devtunnels.ms')))

      callback(allowed ? null : new Error('Origin is not allowed by CORS'), allowed)
    } catch {
      callback(new Error('Origin is not allowed by CORS'), false)
    }
  },
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/health', (_request, response) => response.json({ success: true, data: { status: 'ok' } }))
app.use('/api/v1/auth', authRouter)
app.use('/api/v1/users', userRouter)
app.use('/api/v1/businesses', businessRouter)
app.use('/api/v1/transactions', transactionRouter)
app.use('/api/v1/categories', categoryRouter)
app.use('/api/v1/budgets', budgetRouter)
app.use('/api/v1/reports', reportRouter)
app.use(notFoundHandler)
app.use(errorHandler)
