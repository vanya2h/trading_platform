# Trading Platform

A discretionary trading execution panel built to enforce rules, capture structured trade data, and gradually quantify an edge.

## Why This Exists

Discretionary trading losses are often not the result of a bad strategy — they are the result of a good strategy executed inconsistently. Fear, FOMO, and intuition override the plan in real time: positions get closed early, sizing is based on gut feeling, and there is no written record of why trades were entered or exited.

This platform addresses that by mechanically enforcing trading rules, requiring structured input before and after every trade, and accumulating the data needed to evaluate whether an edge actually exists.

See [docs/motivation.md](docs/motivation.md) for the full context.

## What It Does

**Trade journal** — every trade logged with a structured pre-trade form (thesis, setup type, timeframe, market condition, planned R:R, emotional state) and a post-trade form (exit reason, plan adherence, notes).

**Rules enforcement** — circuit breakers that lock trading when daily loss limit or consecutive loss limit is hit. The platform prevents entry, not just warns.

**Position sizing** — fixed fractional risk model. You set a max risk % per trade; the platform calculates position size from your account balance, entry price, and stop price. You cannot override it upward.

**Performance analytics** — all stats in % and R, never USD. Win rate, expectancy, profit factor, plan adherence rate, early exit rate — broken down by setup type, timeframe, market condition, and emotional state.

**Conditional expectancy** — before each trade, the platform computes your historical expectancy for the specific conditions you are about to trade (setup + timeframe + market condition + emotional state), with a fallback chain when sample size is too small.

**AI pre-trade assistance** — once enough data is collected, an AI receives the pre-computed stats and returns a plain-language interpretation: setup rating, key strengths, red flags, and a summary you must read before confirming. The AI informs; the platform rules block.

**Weekly review** — a structured screen for reviewing the week's trades, comparing week vs. all-time stats, and capturing one required reflection note.

## Docs

- [docs/motivation.md](docs/motivation.md) — the problems this platform solves and the goals behind it
- [docs/plan.md](docs/plan.md) — phased implementation plan with tech stack
- [docs/about.md](docs/about.md) — trade data schema, position sizing rules, performance metrics, AI prompt spec, pre-trade checklist
