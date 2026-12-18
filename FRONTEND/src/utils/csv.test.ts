import { describe, expect, it } from 'vitest'
import { createCsv } from './csv'

describe('CSV export formatting', () => {
  it('quotes cells and escapes embedded quotes', () => {
    expect(createCsv([['Keterangan', 'Nama'], ['Kopi, teh', 'Kedai "Pagi"']]))
      .toBe('"Keterangan","Nama"\r\n"Kopi, teh","Kedai ""Pagi"""')
  })

  it('neutralizes spreadsheet formulas in user-provided cells', () => {
    expect(createCsv([['=HYPERLINK("https://example.test")', '-10']]))
      .toBe('"\'=HYPERLINK(""https://example.test"")","\'-10"')
  })
})
