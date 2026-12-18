import { env } from './config/env.js'

if (!env.DATABASE_URL) {
  console.error('Konfigurasi database belum tersedia: DATABASE_URL wajib diisi di BACKEND/.env')
  process.exitCode = 1
} else {
  const { app } = await import('./app.js')
  app.listen(env.PORT, () => {
    console.log(`API berjalan di http://localhost:${env.PORT}`)
  })
}
