import { expect, test } from "bun:test"
import type { PostmarkEmail } from "lib/db/schema"
import { ServerClient as PostmarkClient } from "postmark"
import { getTestServer } from "tests/fixtures/get-test-server"

test.each(["email", "email/withTemplate"] as const)(
  "POST /%s accepts display names and multiple recipients with the official client",
  async (route) => {
    const { url, ky } = await getTestServer()
    const client = new PostmarkClient("TEST_SERVER_TOKEN", {
      requestHost: new URL(url).host,
      useHttps: false,
    })
    const addresses = {
      From: "Example Sender <sender@example.com>",
      To: '"Doe, Jane" <jane@example.com>, john@example.com',
      Cc: "first@example.com, second@example.com",
      Bcc: '"Test \\"Team\\"" <team@example.com>, Other <other@example.com>',
      ReplyTo: "Support <support@example.com>, replies@example.com",
    }
    const response =
      route === "email"
        ? await client.sendEmail({
            ...addresses,
            Subject: "Test email",
            TextBody: "Test message",
          })
        : await client.sendEmailWithTemplate({
            ...addresses,
            TemplateAlias: "test-template",
            TemplateModel: { name: "Jane" },
          })

    expect(response.ErrorCode).toBe(0)
    expect(response.To).toBe(addresses.To)
    const { emails } = await ky
      .get("_fake/emails/list")
      .json<{ emails: PostmarkEmail[] }>()
    expect(emails).toHaveLength(1)
    expect(emails[0]).toMatchObject(addresses)
  },
)

test.each(["email", "email/withTemplate"] as const)(
  "POST /%s rejects malformed addresses without storing an email",
  async (route) => {
    const { ky } = await getTestServer()
    const email = {
      From: "sender@example.com",
      To: "receiver@example.com",
      TextBody: "Test message",
      TemplateAlias: "test-template",
      TemplateModel: {},
    }

    for (const invalidAddresses of [
      { To: "Valid <valid@example.com>, Name <not-an-email>" },
      { From: "first@example.com, second@example.com" },
    ]) {
      const response = await ky.post(route, {
        json: { ...email, ...invalidAddresses },
        throwHttpErrors: false,
      })
      expect(response.ok).toBe(false)
    }

    const { emails } = await ky
      .get("_fake/emails/list")
      .json<{ emails: PostmarkEmail[] }>()
    expect(emails).toHaveLength(0)
  },
)
