export function buildWhatsAppLink({
  phoneE164,
  message,
}: {
  /** WhatsApp target in E.164 digits, e.g. "2376XXXXXXXX" (no +, no spaces) */
  phoneE164: string
  message: string
}) {
  const base = `https://wa.me/${encodeURIComponent(phoneE164)}`
  const params = new URLSearchParams({ text: message })
  return `${base}?${params.toString()}`
}

