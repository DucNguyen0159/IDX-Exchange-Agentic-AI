# Week 12 — Capstone

The features are already built in Weeks 2–11. This page is how those weeks connect, the architecture diagram, and how to start MySQL, the OpenClaw gateway, and the coordinator on this machine.

## Architecture

The coordinator is the OpenClaw agent. It chooses one skill. Only `whatsapp-assistant` calls `orchestrate`. The other four skills run on their own.

```mermaid
flowchart TD
  msg["User message"]
  wa["WhatsApp"]
  cli["CLI"]
  coord["Coordinator"]
  msg --> wa --> coord
  msg --> cli --> coord

  coord --> waSkill["whatsapp-assistant"]
  coord --> orch["orchestrate"]
  coord --> nl["nl-property-search"]
  coord --> chat["property-chat"]
  coord --> sem["semantic-search"]
  coord --> mail["email-assistant"]
  waSkill --> orch

  orch --> search["Week 3 property search"]
  orch --> market["Week 5 market stats"]
  orch --> rec["Week 7 recommendation"]
  orch --> rag["Week 8 RAG index"]
  orch --> stub["Week 9 email stub"]

  search --> rets[("rets_property")]
  chat --> rets
  market --> rets
  market --> sold[("california_sold")]
  rec --> rets
  rec --> sold
  sem --> vectors["Saved Irvine embeddings"]
  mail --> sold
  mail --> approve["Send only after --send"]
```

`nl-property-search` only turns a sentence into filters, so it has no database arrow. `semantic-search` reads embeddings built earlier from `rets_property` remarks. Week 8 reads the document index. The Week 9 email stub sends nothing. `email-assistant` reads `california_sold` and sends only after you pass `--send`.

## How the weeks connect

A chat message reaches the coordinator. On WhatsApp, Week 10 (`whatsapp-assistant`) calls Week 9 (`orchestrate`), then turns the JSON into short chat text. Week 9 picks an intent and runs the earlier week script.

| Intent | Week | Skill | What it reads |
|--------|------|-------|----------------|
| Property search | 3 | `mls-db-search` | `rets_property` (active listings) |
| Market stats | 5 | `market-stats` | `california_sold`, plus active inventory from `rets_property` |
| Mixed search + market | 3 and 5 together | `orchestrate` | Both tables |
| Recommendation | 7 | `recommend-listings` | `rets_property` embeddings and `california_sold` comps |
| Knowledge question | 8 | `mls-rag` | Indexed handbook and field notes |

These skills sit beside the orchestrator. The coordinator can call them from their own `SKILL.md`:

| Week | Skill | Role |
|------|-------|------|
| 2 | `nl-property-search` | Turns a sentence into search filters |
| 4 | `property-chat` | Remembers city, budget, and type across turns |
| 6 | `semantic-search` | Matches a style or renovation description to saved Irvine embeddings |
| 11 | `email-assistant` | Drafts a weekly market report from `california_sold`. Sends only after `node send.ts <id> --send` |

Week 9 still returns an email stub. The real draft and approve flow is the Week 11 skill. Week 1 is the architecture write-up and has no runtime skill.

## Start the demo

Use three terminals. Credentials stay in `~/projects/idx_ai/.env` (outside this repo). The week scripts load that file by its home path.

**1. MySQL**

```bash
sudo service mysql start
```

The database is the one named by `MYSQL_DATABASE` in `.env`. Active listings are in `rets_property`. Sold comps are in `california_sold`.

**2. Gateway**

Leave this terminal open:

```bash
openclaw gateway
```

Dashboard: the gateway page on port `18789`.

**3. Coordinator**

```bash
openclaw skills list --agent coordinator
openclaw agent --agent coordinator --session-id capstone-1 \
  --message 'Is now a good time to buy in Irvine?'
```

`skills list` should show the week skills as ready, including `orchestrate`, `whatsapp-assistant`, and `email-assistant`. Use a new `--session-id` after reinstalling a skill. If a skill is missing, run `npm run install-skill` in that week's folder.

WhatsApp uses the same gateway. Message the linked chat once the gateway terminal is still open.

## Schema

Column notes for both tables are in [schema.md](schema.md). `rets_property` uses legacy names such as `L_SystemPrice` and `L_Keyword2`. `california_sold` uses RESO-style names such as `ClosePrice` and `BedroomsTotal`.

## Reflection

What worked, and what I would change, is in [reflection.md](reflection.md).
