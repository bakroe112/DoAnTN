import { validateBankAccount } from "@/lib/billing-transfers"
import type {
  BankAccountFields,
  BankAccountGroup,
  SavedBankAccount,
} from "@/lib/types/billing-transfers"
import { getServiceClient } from "./client"

const columns = "id, bank_name, account_number, account_holder"

export async function getSavedBankAccounts(
  userId: string
): Promise<SavedBankAccount[]> {
  const { data, error } = await getServiceClient()
    .from("billing_bank_accounts")
    .select(columns)
    .eq("caregiver_id", userId)
    .order("bank_name")
    .order("id")
  if (error) throw error
  return data ?? []
}

export async function getBankAccountGroups(
  id: string
): Promise<BankAccountGroup[]> {
  const { data, error } = await getServiceClient().rpc(
    "billing_bank_account_groups",
    {
      p_account_id: id,
    }
  )
  if (error) throw error
  return data ?? []
}

export async function saveBankAccount(
  id: string,
  fields: BankAccountFields,
  existing: boolean
) {
  const payload = validateBankAccount(fields)
  const client = getServiceClient()
  const accounts = () => client.from("billing_bank_accounts")
  const result = existing
    ? await accounts().update(payload).eq("id", id).select("id").single()
    : await accounts().insert({ id, ...payload })
  if (!result.error) return
  const { data } = await accounts().select(columns).eq("id", id).maybeSingle()
  if (
    data &&
    Object.entries(payload).every(
      ([field, value]) => data[field as keyof SavedBankAccount] === value
    )
  )
    return
  throw result.error
}

export async function deleteBankAccount(id: string) {
  const { error } = await getServiceClient()
    .from("billing_bank_accounts")
    .delete()
    .eq("id", id)
  if (error) throw error
}
