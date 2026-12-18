import { Router } from 'express'

export function createModuleRouter(moduleName: string) {
  const router = Router()
  router.get('/', (_request, response) => {
    response.json({ success: true, message: `${moduleName} module is ready`, data: [] })
  })
  return router
}
