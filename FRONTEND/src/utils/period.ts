export function getMonthRange(month: string, now = new Date()) {
  const match = /^(\d{4})-(\d{2})$/.exec(month)
  if (!match) throw new RangeError('Month must use YYYY-MM format')

  const year = Number(match[1])
  const monthNumber = Number(match[2])
  if (monthNumber < 1 || monthNumber > 12) throw new RangeError('Month must be between 01 and 12')

  const lastDay = new Date(year, monthNumber, 0).getDate()
  const isCurrentMonth = year === now.getFullYear() && monthNumber === now.getMonth() + 1
  const endDay = isCurrentMonth ? now.getDate() : lastDay

  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(endDay).padStart(2, '0')}`,
  }
}

export function getMonthLabel(month: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(month)
  if (!match) throw new RangeError('Month must use YYYY-MM format')

  const year = Number(match[1])
  const monthNumber = Number(match[2])
  if (monthNumber < 1 || monthNumber > 12) throw new RangeError('Month must be between 01 and 12')

  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(year, monthNumber - 1, 1))
}

export function getDefaultTransactionDate(month: string, now = new Date()) {
  const range = getMonthRange(month, now)
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return month === currentMonth ? range.endDate : range.startDate
}
