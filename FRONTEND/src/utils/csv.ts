function escapeCell(value: string) {
  const safeValue = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value
  return `"${safeValue.replace(/"/g, '""')}"`
}

export function createCsv(rows: string[][]) {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n')
}
