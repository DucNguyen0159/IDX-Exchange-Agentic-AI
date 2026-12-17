# IDX Exchange - Agentic AI Internship

Work for the IDX Exchange Agentic AI internship: a multi-agent real-estate assistant built on [OpenClaw](https://github.com/openclaw/openclaw), backed by MLS data (`rets_property`, `california_sold`).

## Repository layout

```
deliverables/
  week_01/   OpenClaw architecture fundamentals
  week_02/   natural-language property search skill
  week_03/   MLS MySQL query layer (active listings + sold comps)
  week_04/   multi-turn conversational property search
  week_05/   market statistics from sold comps and active inventory
  week_06/   semantic search over saved Irvine listing embeddings
  week_07/   hybrid recommendations with sold-comp price checks
  week_08/   RAG knowledge assistant for MLS terms and fields
  week_09/   multi-agent orchestrator across search, market, recommend, RAG
  week_10/   WhatsApp layer over the Week 9 orchestrator
  week_11/   email agents with draft-then-approve gate and safety guardrails
  week_12/   capstone: startup, architecture, field notes, and reflection
scripts/
  check_secrets.sh   pre-push safety check
requirements.txt     Python dependencies
.env.example         Environment variables template
```

## Setup

Developed on Ubuntu 22.04 (WSL) with Python 3.10.

1. Clone the repo and create a virtual environment:

   ```bash
   git clone git@github.com:DucNguyen0159/IDX-Exchange-Agentic-AI.git
   cd IDX-Exchange-Agentic-AI
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

2. Copy the environment template and fill in your own credentials:

   ```bash
   cp .env.example .env
   ```

3. Install OpenClaw separately by following its [README](https://github.com/openclaw/openclaw). It is not vendored in this repo.

4. MLS SQL dumps are not committed. Import them into your local MySQL instance and point `MYSQL_*` in `.env` at it.

5. Before pushing, run the safety check. It fails if secrets, SQL dumps, or private folders would be committed:

   ```bash
   bash scripts/check_secrets.sh
   ```

## Deliverables

| Week | Topic |
|------|-------|
| [Week 1](deliverables/week_01/README.md) | OpenClaw architecture fundamentals |
| [Week 2](deliverables/week_02/README.md) | Natural-language property search skill |
| [Week 3](deliverables/week_03/README.md) | MLS MySQL query layer (active listings + sold comps) |
| [Week 4](deliverables/week_04/README.md) | Multi-turn conversational property search |
| [Week 5](deliverables/week_05/README.md) | Market statistics from sold comps and active inventory |
| [Week 6](deliverables/week_06/README.md) | Semantic search over saved Irvine listing embeddings |
| [Week 7](deliverables/week_07/README.md) | Hybrid recommendations with sold-comp price checks |
| [Week 8](deliverables/week_08/README.md) | RAG knowledge assistant for MLS terms and fields |
| [Week 9](deliverables/week_09/README.md) | Multi-agent orchestrator across search, market, recommend, RAG |
| [Week 10](deliverables/week_10/README.md) | WhatsApp layer over the Week 9 orchestrator |
| [Week 11](deliverables/week_11/README.md) | Email agents with draft-then-approve gate and safety guardrails |
| [Week 12](deliverables/week_12/README.md) | Capstone: startup, architecture, field notes, and reflection |
