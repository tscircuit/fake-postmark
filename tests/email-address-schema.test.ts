import { expect, test } from "bun:test"
import {
  emailAddressSchema,
  emailAddressListSchema,
} from "lib/email-address-schema"

test.each([
  "sender@example.com",
  "Example Sender <sender@example.com>",
  '"Doe, Jane" <jane@example.com>',
  '"Test \\"Team\\"" <team@example.com>',
  "<sender@example.com>",
])("accepts and preserves a single mailbox: %s", (address) => {
  expect(emailAddressSchema.parse(address)).toBe(address)
  expect(emailAddressListSchema.parse(address)).toBe(address)
})

test.each([
  "first@example.com, second@example.com",
  '"Doe, Jane" <jane@example.com>, John <john@example.com>',
  " first@example.com , second@example.com ",
])("accepts and preserves a mailbox list: %s", (addresses) => {
  expect(emailAddressListSchema.parse(addresses)).toBe(addresses)
  expect(emailAddressSchema.safeParse(addresses).success).toBe(false)
})

test.each([
  "",
  " ",
  "not-an-email",
  "Name <not-an-email>",
  "Name <sender@example.com",
  "Name sender@example.com>",
  "Name <sender@example.com> trailing text",
  '"Unclosed <sender@example.com>',
  'Unquoted "name" <sender@example.com>',
  "Name\r\n <sender@example.com>",
  "Name\u0000 <sender@example.com>",
])("rejects malformed mailboxes: %s", (address) => {
  expect(emailAddressSchema.safeParse(address).success).toBe(false)
  expect(emailAddressListSchema.safeParse(address).success).toBe(false)
})

test.each([
  ",first@example.com",
  "first@example.com,",
  "first@example.com,,second@example.com",
  "first@example.com, not-an-email",
  '"Doe, Jane <jane@example.com>, john@example.com',
  "first@example.com; second@example.com",
])("rejects malformed mailbox lists: %s", (addresses) => {
  expect(emailAddressListSchema.safeParse(addresses).success).toBe(false)
})
