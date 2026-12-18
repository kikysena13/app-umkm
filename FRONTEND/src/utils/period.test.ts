import { describe, expect, it } from 'vitest'
import { getDefaultTransactionDate, getMonthRange } from './period'

describe('month period helpers', () => {
  it('uses the full length of historical months, including leap years', () => {
    expect(getMonthRange('2024-02', new Date(2026, 11, 18))).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    })
  })

  it('ends the current month at today to preserve month-to-date reporting', () => {
    expect(getMonthRange('2026-12', new Date(2026, 11, 18))).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-18',
    })
  })

  it('chooses a transaction date inside the selected period', () => {
    const now = new Date(2026, 11, 18)
    expect(getDefaultTransactionDate('2026-12', now)).toBe('2026-12-18')
    expect(getDefaultTransactionDate('2025-02', now)).toBe('2025-02-01')
  })

  it('rejects invalid month values', () => {
    expect(() => getMonthRange('2026-13')).toThrow(RangeError)
  })
})
