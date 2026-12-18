
export type ApiResponse<T> = { success: boolean; message: string; data: T }
export type PaginatedResponse<T> = ApiResponse<{ items: T[]; pagination: { page: number; limit: number; totalItems: number; totalPages: number } }>
export type TransactionType = 'INCOME' | 'EXPENSE'
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'QRIS' | 'EWALLET' | 'OTHER'
export type MemberRole = 'OWNER' | 'ADMIN' | 'CASHIER' | 'STAFF'

export type Category = {
  id: string
  name: string
  transactionType: TransactionType
  icon: string
  colorHex: string
  isArchived: boolean
}
export type Transaction = {
  id: string
  description: string
  amount: string
  transactionType: TransactionType
  paymentMethod: PaymentMethod
  transactionDate: string
  category: Category
}
export type Budget = {
  id: string
  category: Category
  amount: string
  usedAmount: string
  periodStart: string
  periodEnd: string
  alertThresholdPercent: string
}
export type Business = { id: string; name: string; businessType: string | null; description: string | null; role?: MemberRole }
export type User = { id: string; name: string; email: string; avatarUrl?: string | null }
export type CashFlowPoint = { date: string; income: string; expense: string }
export type CategoryExpense = { name: string; amount: string; colorHex: string }
export type FinancialSummary = {
  period: { start: string; end: string }
  income: string
  expense: string
  balance: string
  budgetRemaining: string
}
