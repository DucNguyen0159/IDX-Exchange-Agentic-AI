# Week 9 - Multi-agent orchestration

Weeks 3–8 each shipped as their own skill. This week is the router on top: one message in, pick an intent, call the right week CLI(s), return one JSON result.

Intents: `search`, `market`, `recommend`, `knowledge`, `mixed`, `email`, `unknown`. Classification is rule-based so a simple label does not burn Gemini quota. `mixed` means search and market signals in the same sentence — the handbook Pasadena example.

The orchestrator does not reimplement MySQL or RAG. It shells out to the existing week scripts under `deliverables/week_0N`, using an absolute repo path so the OpenClaw skill copy still finds them. Email is a stub that returns `pending_approval`; real send/approve is Week 11.

### Which agent does what

| Intent | Agent | Week / CLI | Used for |
|--------|--------|------------|----------|
| `search` | `propertySearchAgent` | Week 3 `searchFromQuery.ts` | Active homes from `rets_property` |
| `market` | `marketStatsAgent` | Week 5 `market.ts` | City stats from `california_sold` + active inventory |
| `recommend` | `recommendationAgent` | Week 7 `recommend.ts` | Similar listings + sold-comp check (needs a listing id) |
| `knowledge` | `ragAgent` | Week 8 `rag.ts` | Definitions / field meanings from indexed docs |
| `mixed` | search + market in parallel | Week 3 + Week 5 | Homes and “are prices rising?” in one reply |
| `email` | `emailDraftAgent` | stub only | Draft placeholder; no send until Week 11 |

For the live Pasadena question, intent was `mixed`: **market stats** came from `marketStatsAgent` (median, +17.7% trend, months of supply), and **listings** came from `propertySearchAgent` (the affordable actives list).

---

## Files

| File | Purpose |
|------|---------|
| `intent.ts` | Label a message with one intent |
| `agents.ts` | Run Week 3 / 5 / 7 / 8 CLIs (and the email stub) |
| `orchestrate.ts` | Classify, route, and for `mixed` merge search + market |
| `test.ts` | Intent checks + live mixed Pasadena run |
| `SKILL.md` | OpenClaw skill `orchestrate` |
| `package.json` | `npm test` and `npm run install-skill` |
| `tsconfig.json` | Editor type checking only |

---

## CLI check

```bash
cd deliverables/week_09

# Intent only — no database / API calls.
node intent.ts 'Find me affordable homes in Pasadena and tell me whether prices are rising.'
node intent.ts 'What does DOM mean?'
node intent.ts 'Is now a good time to buy in Irvine?'
node intent.ts 'I like listing 1136991548. Recommend similar homes.'
node intent.ts 'Show me 3 bed condos in Irvine under 1.5M'

# Single-intent routes (MySQL up for search/market; Week 8 index for knowledge).
node orchestrate.ts 'henry' 'What does DOM mean?'
node orchestrate.ts 'henry' 'Is now a good time to buy in Irvine?'
node orchestrate.ts 'henry' 'Show me 3 bed condos in Irvine under 1.5M'

# Handbook mixed example: search + market in parallel.
node orchestrate.ts 'henry' 'Find me affordable homes in Pasadena and tell me whether prices are rising.'

# Test suite
npm test
```

Intent labels from this machine: `mixed`, `knowledge`, `market`, `recommend`, `search`.

Mixed Pasadena summary used in the live test:

| Field | Value |
|-------|-------|
| City | Pasadena |
| Active listings returned | 10 |
| Median close price | $1,292,385 |
| Trend (first→last month in window) | +17.7% |
| Months of supply | 6.7 |

`npm test` → **12 passed / 0 failed**.

---

## Coordinator

```bash
npm run install-skill
openclaw skills list --agent coordinator   # orchestrate should be ready
```

Gateway running (`openclaw gateway`), then:

```bash
openclaw agent --agent coordinator --session-id week9-live-1 \
  --message 'Find me affordable homes in Pasadena and tell me whether prices are rising.'
```

That reply said Pasadena prices were rising (+17.7%), median about $1,292,385, 6.7 months of supply, and listed the same affordable actives as the CLI. Same split as above: market block from Week 5, listing cards from Week 3, both routed by `orchestrate`.

![Coordinator mixed Pasadena reply](coordinator_mixed.jpg)
