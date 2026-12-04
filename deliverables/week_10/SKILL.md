---
name: whatsapp-assistant
description: WhatsApp entry point for the IDX orchestrator. Formats search, market, recommend, knowledge, and mixed replies for chat. Prefer this over calling week skills separately when the user is on WhatsApp.
metadata: { "openclaw": { "requires": { "bins": ["node"] } } }
---

# WhatsApp IDX assistant

Use this skill for WhatsApp (and any chat where a short formatted reply is better
than raw JSON). It runs Week 9 `orchestrate`, then formats the result for chat.

## How to run it

~~~bash
node {baseDir}/whatsapp.ts '<stable user id>' '<latest message, verbatim>'
~~~

Always wrap both arguments in single quotes. If the message contains a single
quote, write it as `'\''`. Never use double quotes around the message.

Use a stable user id for that chat (WhatsApp sender id is ideal).

## What to reply

The script prints plain text only (not JSON).

1. Send that text back to the user as-is, or with light cleanup only.
2. Do not invent listings, prices, or market numbers beyond what the script printed.
3. If the script says it hit an issue, say that and ask them to try again.
4. Prefer this skill over calling `orchestrate`, `market-stats`, `mls-db-search`,
   or `recommend-listings` separately on WhatsApp.
