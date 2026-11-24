"use client"

import { useEffect, useRef, useState } from "react"
import {
  getBillingHistory,
  getPaymentPayees,
  recordPayment,
} from "@/lib/services/billing"
import { getGroupMembers } from "@/lib/services/care-group"
import type { BillingFilter, PaymentDraft } from "@/lib/types/billing"
import { errorMessage } from "@/lib/utils/error-message"
import { attachPaymentReceipt } from "@/lib/services/billing-receipts"
import { validateReceiptFile } from "@/lib/payment-receipts"
import { useResource } from "./use-resource"

export function useBilling(
  groupId: string,
  userId: string,
  filter: BillingFilter
) {
  const key = JSON.stringify({ groupId, userId, ...filter })
  const history = useResource(
    key,
    getBillingHistory,
    "Không thể tải lịch sử thanh toán."
  )
  const members = useResource(
    groupId,
    getGroupMembers,
    "Không thể tải danh sách caregiver."
  )
  const payees = useResource(
    groupId,
    getPaymentPayees,
    "Không thể tải caregiver trong lịch sử thanh toán."
  )
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [recordedId, setRecordedId] = useState<string | null>(null)
  const { refresh } = history
  const refreshMembers = members.refresh
  const refreshPayees = payees.refresh

  useEffect(() => {
    const reload = () => {
      refresh()
      refreshMembers()
      refreshPayees()
    }
    window.addEventListener("focus", reload)
    return () => window.removeEventListener("focus", reload)
  }, [refresh, refreshMembers, refreshPayees])

  async function save(
    id: string,
    draft: PaymentDraft,
    file: File | null = null
  ) {
    if (saving.current) return false
    saving.current = true
    setBusy(true)
    setError(null)
    setMessage(null)
    let paymentSaved = false
    try {
      if (file) validateReceiptFile(file)
      await recordPayment(groupId, id, draft)
      paymentSaved = true
      setRecordedId(id)
      if (file) await attachPaymentReceipt(id, file)
      setMessage("Đã ghi nhận thanh toán.")
      refresh()
      refreshPayees()
      return true
    } catch (cause) {
      if (paymentSaved) {
        refresh()
        refreshPayees()
      }
      setError(
        errorMessage(
          cause,
          paymentSaved
            ? "Thanh toán đã được ghi nhận nhưng chưa lưu được biên lai. Giữ form và thử lại để bổ sung biên lai."
            : "Không thể ghi nhận thanh toán."
        )
      )
      return false
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return {
    ...history,
    members,
    payees,
    busy,
    mutationError: error,
    message,
    recordedId,
    save,
    clearFeedback: () => {
      setError(null)
      setMessage(null)
      setRecordedId(null)
    },
  }
}
