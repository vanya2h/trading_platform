# Trading Panel — Implementation Plan

## Tech Stack

- **React Router v7** + **Vite** — client-side only, no SSR
- **Tailwind CSS** — utility-first styling
- **Radix UI** — accessible, unstyled component primitives
- **Jotai** — atomic state management
- **Hyperliquid API** — trade execution and account data

---

Phased delivery. Each phase must be fully usable before the next begins.
The first priority is data collection — without data, nothing else (AI, analytics, automation) has value.

---

## Phase 1 — Trade Journal (MVP)

**Goal:** Be able to log trades manually with all the fields needed for future analysis. No integrations, no stats, no enforcement. Just structured data capture.

**What to build:**

- New trade flow:
  - Pre-trade form: thesis, setup type, timeframe, market condition, planned R:R, emotional state, risk %
  - Pre-trade checklist (manual checkboxes, no enforcement yet)
  - Trade entry: asset, direction (long/short), entry price, stop price, position size (manual)
- Close trade flow:
  - Post-trade form: exit price, exit reason, did you follow the plan, emotional state at exit, notes
- Trade list screen:
  - All trades, sorted by date
  - Status: open / closed
  - Basic fields visible: asset, setup type, result (W/L), PnL in R
- Storage: PGLite

**Definition of done:** You can log a full trade (entry + exit) with all fields and see it in the list.

---

## Phase 2 — Basic Statistics

**Goal:** Turn the collected data into numbers you can act on. Make the journal useful beyond just logging.

**Dependencies:** Phase 1 complete, ideally 20+ trades logged.

**What to build:**

- Stats screen with:
  - Win rate (overall and per setup type)
  - Average win in R, average loss in R
  - Expectancy overall and per setup type
  - Profit factor
  - Plan adherence rate
  - Early exit rate
  - Max consecutive losses
- Equity curve (cumulative R over time, not USD)
- Per-setup-type breakdown table
- All figures in % or R — no USD amounts on stats screens

**Definition of done:** You can look at the stats screen and answer "which setup is my best?" and "what is my overall expectancy?"

---

## Phase 3 — Rules Enforcement & Position Sizing

**Goal:** The platform enforces your trading rules so you cannot override them in the moment.

**Dependencies:** Phase 1 complete.

**What to build:**

- Settings screen:
  - Max risk % per trade
  - Daily loss limit % (locks trading if hit)
  - Max consecutive losses before lock (e.g. 2)
  - Account balance (manual input for now)
- Position size calculator:
  - Inputs: account balance, risk %, entry price, stop price
  - Output: position size in contracts/units
  - Shown on the pre-trade form, replacing the manual size field
- Circuit breaker logic:
  - Check daily PnL before allowing new trade entry
  - Check consecutive losses before allowing new trade entry
  - If locked: show lock screen with reason and unlock time
- Pre-trade checklist enforcement:
  - All boxes must be checked before the "Enter Trade" button activates

**Definition of done:** You cannot enter a trade if daily loss limit is hit or consecutive loss limit is hit. Position size is always calculated, never typed manually.

---

## Phase 4 — Behavioral Analytics & Conditional Expectancy

**Goal:** Surface psychological patterns in your data. Make the stats smart enough to be a pre-trade signal.

**Dependencies:** Phase 2 complete, ideally 50+ trades logged.

**What to build:**

- Behavioral stats:
  - Win rate and expectancy by emotional state bucket (1–2 / 3 / 4–5)
  - Performance by time of day (4h buckets)
  - Performance by day of week
  - Correlation table: emotion at entry vs. outcome
- Conditional expectancy on pre-trade screen:
  - Compute using fallback chain (setup + timeframe + condition + emotion → broaden until n ≥ 20)
  - Show n (sample size) and which fallback level was used
  - Display alongside the pre-trade form before entry
- Weekly review screen:
  - All trades for the week grouped by setup
  - Week stats vs. all-time
  - Best/worst trades of the week
  - Required reflection field: "one thing to change or reinforce"

**Definition of done:** Before entering a trade you can see the conditional expectancy for that specific setup/condition/emotion combination. Weekly review is completable in under 5 minutes.

---

## Phase 5 — Hyperliquid Integration

**Goal:** Replace all manual price/size fields with live data from Hyperliquid. Platform becomes the execution layer, not just a journal.

**Dependencies:** Phases 1–3 complete and working well.

**What to build:**

- Connect Hyperliquid API (read + write)
- Auto-fill on trade entry:
  - Asset list from open positions or watchlist
  - Live price feed
  - Account balance pulled in real time (replaces manual input)
- Auto-fill on trade close:
  - Detect position close event, auto-populate exit price and PnL
  - Trigger post-trade form automatically
- Execute trades from the platform:
  - Submit order via Hyperliquid API after pre-trade checklist confirmed
  - Platform sets stop loss on Hyperliquid at the price you entered
- Server-side stop losses:
  - Stop is placed on Hyperliquid immediately at entry, not managed manually

**Definition of done:** A trade can be fully executed (entry + stop placement) from within the platform. All price data is live, no manual price entry.

---

## Phase 6 — AI Pre-Trade Assistance

**Goal:** Use accumulated journal data to get an AI interpretation before each trade.

**Dependencies:** Phase 4 complete, ideally 100+ trades logged with consistent fields.

**What to build:**

- Pre-trade AI call:
  - Platform builds prompt from pre-computed stats (see doc.md prompt format spec)
  - Call Claude API with the prompt
  - Display AI response inline on the pre-trade screen, below the platform stats
- AI output format (enforced via system prompt):
  - Setup rating: Strong / Neutral / Weak / Avoid + one-line reason
  - Key strengths (2–3 bullets)
  - Key weaknesses / red flags (2–3 bullets)
  - One-paragraph plain-language summary
- UX:
  - Stats load instantly (computed locally)
  - AI response loads async — show spinner, do not block the form
  - If AI call fails or times out, trade can still proceed — stats are always visible

**Definition of done:** Before every trade, you see both the computed stats and an AI interpretation that references your actual trading patterns by name.

---

## Deferred (Post Phase 6)

- Automated strategy execution (quantized edge running without manual input)
- Multi-account support
- Mobile view
- Export / backup of journal data
- Backtesting against historical price data
