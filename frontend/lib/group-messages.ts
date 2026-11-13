export const MESSAGE_MAX_LENGTH = 2000

export function validateMessage(content: string, allowEmpty = false) {
  const text = content.trim()
  if (!text && !allowEmpty) throw new Error("Vui lòng nhập nội dung tin nhắn.")
  if (Array.from(text).length > MESSAGE_MAX_LENGTH)
    throw new Error("Tin nhắn không được quá 2.000 ký tự.")
  return text
}
