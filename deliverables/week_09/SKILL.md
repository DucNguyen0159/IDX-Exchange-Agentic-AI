---
name: orchestrate
description: Route a user message to the right IDX skill. Handles search, market stats, recommendations, RAG definitions, email stubs, and mixed search+market questions. Use this as the single entry point when the intent is unclear or spans more than one agent.
metadata: { "openclaw": { "requires": { "bins": ["node"] } } }
---

# Multi-agent orchestrator

Use this skill for almost any IDX real-estate question when you are not sure which
specialized skill to call, or when the user asks for homes and market context in
one message.

## How to run it

~~~bash
node {baseDir}/orchestrate.ts '<stable user id>' '<message, verbatim>'
~~~

Always wrap both arguments in single quotes. If the message contains a single
quote, write it as `'\''`. Never use double quotes around the message.

Use a stable user id for the chat (WhatsApp sender id, or the OpenClaw session id).

## What to reply

The script prints JSON with `intent` and `result`.

1. Say which intent was chosen.
2. For `search`, list a few homes from `result.cards` (or nested listing cards).
3. For `market`, report the city figures from `result`.
4. For `knowledge`, give `result.answer` and mention top sources.
5. For `recommend`, list the top similar homes and comps notes.
6. For `mixed`, use `result.summary` first: city, listing count, top listings,
   median close price, and trendChangePct. Then add detail if needed.
7. For `email`, say it is a pending draft stub (Week 11) and do not claim an
   email was sent.
8. Use only what the script printed. If it fails, report the error.
