# Week 10 - WhatsApp communication layer

Week 9 built the router. This week puts that router on WhatsApp as the main chat UI: message in → `orchestrate()` → short formatted reply back.

WhatsApp itself was already linked from earlier weeks. The new piece is `whatsapp-assistant`: call Week 9, then turn JSON into chat text (city market line, then home cards).

Flow: WhatsApp → OpenClaw → `whatsapp.ts` → Week 9 orchestrate → format → WhatsApp.

For a mixed question, Week 5 supplies the market numbers and Week 3 supplies the listings. The formatter just makes them readable on a phone.

---

## Files

| File | Purpose |
|------|---------|
| `format.ts` | Turn orchestrator JSON into WhatsApp text |
| `whatsapp.ts` | `onWhatsAppMessage`: run Week 9, then format |
| `sample-mixed.json` | Saved Pasadena mixed payload for formatter-only checks |
| `SKILL.md` | OpenClaw skill `whatsapp-assistant` |
| `package.json` | `npm run install-skill` |
| `tsconfig.json` | Editor type checking only |

---

## CLI check

```bash
cd deliverables/week_10

# Formatter only (no MySQL). Uses sample-mixed.json.
node format.ts

# Full handler: Week 9 orchestrate + format (MySQL up for search/market).
node whatsapp.ts 'henry' 'Find me affordable homes in Pasadena and tell me whether prices are rising.'
node whatsapp.ts 'henry' 'Is now a good time to buy in Irvine?'
node whatsapp.ts 'henry' 'Show me 3 bed condos in Irvine under 1.5M'
```

`format.ts` / mixed WhatsApp reply shape:

```text
*Pasadena* — prices look rising (+17.7%).
Median close $1,292,385 | Supply 6.7 months.

Homes (10):
1. *1115 Cordova Street 123, Pasadena*
   $369,900 | 0bd/1.0ba | 481 sqft
...
```

Irvine market CLI check matched Week 5: median $1,494,444, DOM 39.7, list-to-close 98%, supply 7.9, trend +2.6%. Condo search started at 44 Fallbrook.

You may see `injected env` lines from child week scripts on stderr. The reply text is what matters for chat.

---

## WhatsApp live

```bash
npm run install-skill
openclaw skills list --agent coordinator   # whatsapp-assistant should be ready
```

Gateway running (`openclaw gateway`), then message yourself:

> find me affordable homes in pasadena and tell me whether prices are rising

Live reply matched the CLI numbers: prices rising +17.7%, median close $1,292,385, 6.7 months of supply, and the same affordable Pasadena actives.

![Pasadena market on WhatsApp](whatsapp_pasadena_1.jpg)

![Median and first listings](whatsapp_pasadena_2.jpg)

![More Pasadena listings](whatsapp_pasadena_3.jpg)
