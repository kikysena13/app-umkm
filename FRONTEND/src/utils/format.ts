
export function formatCurrencyIDR(value: string | number): string {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(number).replace(/\s/g, ' ')
}

export function formatDateID(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(`${value}T00:00:00`) : value
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}
