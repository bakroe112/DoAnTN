export type BankAccountFields = {
  bank_name: string
  account_number: string
  account_holder: string
}

export type SavedBankAccount = BankAccountFields & { id: string }

export type BankAccountGroup = { group_id: string; group_name: string | null }

export type GroupTransferSettings = {
  bank_account_id: string | null
  qr_path: string | null
  revision: string
}

export type TransferDetails = {
  bank_name: string | null
  account_number: string | null
  account_holder: string | null
  qr_path: string | null
}
