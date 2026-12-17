# Week 12 reflection

## What worked

Building one skill each week worked. By Week 12 the assistant could search active homes, answer a market question, recommend similar homes, explain an MLS term, and draft an email. I did not have to rebuild those pieces for the capstone.

The Week 9 orchestrator is the part that made the earlier weeks useful together. A mixed question, such as homes in Pasadena and whether prices are rising, runs Week 3 and Week 5 at the same time. Week 10 turns that result into a short WhatsApp reply. I checked this on WhatsApp, and the numbers matched the command-line result.

Week 11 email is the safety piece I care about most. A draft is saved as `pending_approval`. Nothing is sent until I run `node send.ts <id> --send` for that exact draft. I sent one test message to myself and saw it in Gmail. The guardrail tests pass 12 out of 12, and they do not send real email. They block a send without approval, a bad address, a query with no row limit, and a password printed in a log.

Two smaller choices also held up. Skills load `~/projects/idx_ai/.env` by a home path, so the copy under OpenClaw still sees the database settings. Week 6 and Week 7 reuse saved embeddings, so a similar-home question does not call Gemini again.

## What I would change

WhatsApp always calls the orchestrator. The orchestrator does not call the memory skill, the style-search skill, or the real email skill. A follow-up that adds a budget only remembers the city if I run `property-chat` directly. A sentence like "renovated with a pool" only uses the embeddings if I run `semantic-search` directly. An email request on WhatsApp still hits the Week 9 stub and does not send. I would point those three paths at the skills that already exist, and keep the `--send` approval on the email path.

The embedding index is only 40 active Irvine listings. The recommendation is honest inside that set, but it is not the full MLS. I would embed more cities before calling it a general recommendation engine.

The two tables use different column names for the same idea. An active price is `L_SystemPrice`. A sold price is `ClosePrice`. I would keep the schema notes next to the queries so the next person does not mix them up.

Gemini's free tier was the other limit. Live coordinator turns failed when the project hit the per-minute cap, even though the command-line skills were fine. I would separate the chat key from any scheduled jobs, or use a quota that can cover a demo.
