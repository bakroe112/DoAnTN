"use client"

import { MessageQuestionIcon } from "@hugeicons/core-free-icons"
import { useRef, useState, type FormEvent } from "react"
import {
  sendSupportRequest,
  SUPPORT_MESSAGE_MAX_LENGTH,
  SUPPORT_SUBJECT_MAX_LENGTH,
} from "@/lib/services/account-support"
import { errorMessage } from "@/lib/utils/error-message"
import { ShortcutButton } from "@/src/components/shared/shortcut-button"
import { Button } from "@/src/components/ui/button"
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  PersistentDialog,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"

export function SupportRequestDialog() {
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)
  const lastAttempt = useRef<Parameters<typeof sendSupportRequest>[0] | null>(
    null
  )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = subject.trim()
    const body = message.trim()
    if (submitting.current || !title || !body) return

    submitting.current = true
    setSending(true)
    setError(null)
    try {
      const previous = lastAttempt.current
      const draft =
        previous?.subject === title && previous.message === body
          ? previous
          : { id: crypto.randomUUID(), subject: title, message: body }
      lastAttempt.current = draft
      await sendSupportRequest(draft)
      lastAttempt.current = null
      setSubject("")
      setMessage("")
      setSent(true)
    } catch (cause) {
      setError(errorMessage(cause, "Không thể gửi yêu cầu. Vui lòng thử lại."))
    } finally {
      submitting.current = false
      setSending(false)
    }
  }

  return (
    <PersistentDialog
      onOpenChange={(open, event) => {
        if (!open && submitting.current) event.cancel()
        if (open) {
          setSent(false)
          setError(null)
        }
      }}
    >
      <DialogTrigger render={<ShortcutButton icon={MessageQuestionIcon} />}>
        Gửi yêu cầu
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Gửi yêu cầu hỗ trợ</DialogTitle>
          <DialogDescription>
            Gửi vấn đề hoặc góp ý của bạn đến quản trị viên.
          </DialogDescription>
        </DialogHeader>
        {sent ? (
          <>
            <FeedbackMessage variant="success">
              Đã gửi yêu cầu đến quản trị viên.
            </FeedbackMessage>
            <DialogFooter>
              <DialogClose render={<Button size="lg" />}>Xong</DialogClose>
            </DialogFooter>
          </>
        ) : (
          <form className="space-y-4" onSubmit={submit} aria-busy={sending}>
            <FormField label="Tiêu đề">
              <Input
                required
                maxLength={SUPPORT_SUBJECT_MAX_LENGTH}
                readOnly={sending}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              />
            </FormField>
            <FormField label="Nội dung">
              <Textarea
                required
                maxLength={SUPPORT_MESSAGE_MAX_LENGTH}
                rows={5}
                readOnly={sending}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
            </FormField>
            <FeedbackMessage>{error}</FeedbackMessage>
            <DialogFooter>
              <Button
                type="submit"
                size="lg"
                disabled={sending || !subject.trim() || !message.trim()}
              >
                {sending ? "Đang gửi…" : "Gửi yêu cầu"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </PersistentDialog>
  )
}
