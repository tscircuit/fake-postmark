import { z } from "zod"

const bareEmailSchema = z.string().email()

const isMailbox = (value: string): boolean => {
  if (/\p{Cc}/u.test(value)) return false

  const mailbox = value.trim()
  if (bareEmailSchema.safeParse(mailbox).success) return true

  // Allow a display name (including quoted commas/escaped quotes) before <email>.
  const namedMailbox = mailbox.match(
    /^(?:"(?:[^"\\]|\\.)*"\s*|[^<>"\\,;]+)?<([^<>]+)>$/,
  )
  return !!namedMailbox && bareEmailSchema.safeParse(namedMailbox[1]).success
}

const isMailboxList = (value: string): boolean => {
  const mailboxes: string[] = []
  let start = 0
  let quoted = false
  let escaped = false

  for (let i = 0; i < value.length; i++) {
    const character = value[i]
    if (escaped) {
      escaped = false
    } else if (quoted && character === "\\") {
      escaped = true
    } else if (character === '"') {
      quoted = !quoted
    } else if (character === "," && !quoted) {
      mailboxes.push(value.slice(start, i))
      start = i + 1
    }
  }

  mailboxes.push(value.slice(start))
  return !quoted && !escaped && mailboxes.every(isMailbox)
}

export const emailAddressSchema = z.string().refine(isMailbox, {
  message: "Invalid email address",
})

export const emailAddressListSchema = z.string().refine(isMailboxList, {
  message: "Invalid email address list",
})
