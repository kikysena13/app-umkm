import type { ErrorRequestHandler, RequestHandler } from 'express'

export const notFoundHandler: RequestHandler = (request, response) => {
  response.status(404).json({ success: false, message: `Route ${request.method} ${request.path} tidak ditemukan` })
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error(error)
  response.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' })
}
