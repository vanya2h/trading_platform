## Trade Data Schema

Every trade must capture the following fields consistently. Without this, pattern analysis is impossible.

**Auto-filled from Hyperliquid:**

- Asset / pair
- Entry price, exit price, stop price
- Position size (contracts)
- Entry timestamp, exit timestamp
- PnL in % (not USD — display USD only in history, never during live trade)

**User-provided before entry (pre-trade form):**

- Thesis (free text — why are you entering?)
- Setup type (tag: breakout / reversal / range / momentum / other)
- Timeframe (1m / 5m / 15m / 1h / 4h / 1d)
- Market condition (trending / ranging / volatile)
- Planned R:R ratio (e.g. 1:2)
- Max risk % accepted (must match position size calc — platform enforces this)
- Emotional state at entry (1–5 scale: 1 = calm, 5 = FOMO/fear)
- Pre-trade checklist confirmed (checkbox)

**User-provided after exit (post-trade form):**

- Did you follow the plan? (yes / partially / no)
- Exit reason (target hit / stop hit / manual early exit / manual late exit)
- Post-trade notes (free text)
- Emotional state at exit (1–5)

---

## Position Sizing Rules

Intuition-based sizing is one of the root causes of the problems listed above. The platform must calculate size for the user.

**Model: Fixed Fractional Risk**

- User defines max risk per trade as % of account (e.g. 1%)
- Platform formula: `position size = (account balance × risk%) / (entry price − stop price)`
- Platform enforces this — user cannot manually override to a larger size
- Account balance pulled from Hyperliquid API in real time

**Guardrails:**

- Daily loss limit: if daily PnL hits −X% (user-defined), platform locks trading until next day
- Consecutive loss limit: if N losses in a row (user-defined), platform locks trading until next day
- Max risk per trade: hard cap (user-defined), platform blocks entry if exceeded

---

## Performance Metrics

All metrics displayed in % not USD. The goal is to detach from dollar amounts and evaluate the system objectively.

**Core stats (per setup type and overall):**

- Win rate = wins / total trades
- Average win % and average loss %
- Expectancy = (win rate × avg win) − (loss rate × avg loss) — this is the key number
- Profit factor = gross profit / gross loss
- Max consecutive losses
- Average R:R planned vs. actual

**Conditional (per-trade) expectancy:**

As data accumulates, expectancy can be calculated for the specific conditions of each trade rather than globally. This turns expectancy from a historical stat into a pre-trade signal.

Formula applied at trade entry time:

```
conditional_expectancy(setup, timeframe, market_condition, emotion_range) =
  win_rate(filtered) × avg_win(filtered) − loss_rate(filtered) × avg_loss(filtered)
```

Fallback chain when sample size is too small (< 20 trades in bucket):

1. Exact match: setup + timeframe + market condition + emotion range
2. Drop emotion range → setup + timeframe + market condition
3. Drop market condition → setup + timeframe
4. Drop timeframe → setup type only
5. n < 20 at setup level → display "not enough data yet"

Always show sample size (n) alongside the expectancy estimate so you know how much to trust it. A positive expectancy with n=5 means nothing; with n=50 it means something.

**Behavioral stats (to find psychological patterns):**

- Win rate by emotional state at entry (correlate calm trades vs. FOMO trades)
- Early exit rate (how often you exit before target)
- Plan adherence rate (% of trades where you followed the plan)
- Performance by time of day / day of week

**Dashboard views:**

- Overall stats (all time)
- Per setup type breakdown
- Recent N trades (rolling window, user-defined)
- Equity curve in %

---

## AI Assistance (Pre-Trade)

Before each trade is confirmed, the platform queries an AI with context from the journal. We will use claude code using api key for this.

**Input context sent to AI:**

- Current setup type, timeframe, market condition
- User's emotional state (just entered in pre-trade form)
- Last 20–50 trades of the same setup type (win/loss, R:R, adherence)
- Current streak (winning or losing)
- Time of day / day of week performance stats

**Platform pre-computes and displays (before AI is invoked):**

- Conditional expectancy for this setup (with sample size and fallback level shown)
- Historical win rate under matching conditions
- Current streak
- Time of day / day of week performance stats

**AI receives the pre-computed stats as input and outputs interpretation only:**

- Setup rating: Strong / Neutral / Weak / Avoid — with a one-line reason
- Key strengths for this specific trade (e.g. "this setup has your highest expectancy when calm")
- Key weaknesses / red flags (e.g. "win rate on this setup drops significantly at this time of day")
- One-paragraph plain-language summary the user must read before confirming

The AI never recalculates or re-states numbers — it only interprets what the platform already computed. The AI does not block the trade — it informs. The platform rules (circuit breakers) block.

**Prompt format (what gets sent to the AI):**

Use structured markdown sections. Never send raw trade rows — send computed aggregates + a small focused sample. Each section answers one question.

```
## Current Trade Context
- Asset: BTC-PERP
- Setup: Breakout
- Timeframe: 15m
- Market condition: Trending
- Emotional state: 2/5
- Planned R:R: 1:2.5
- Time: Sunday 14:30 UTC

## Stats for This Setup (Breakout, 15m, Trending) [n=34, fallback: level 1]
- Win rate: 58% | Expectancy: +0.42R
- Avg win: 1.8R | Avg loss: 0.9R
- Plan adherence: 71% | Early exit rate: 38%

## Emotional State Breakdown (Breakout, all conditions)
- Emotion 1–2: 22 trades | Win rate: 68% | Expectancy: +0.71R
- Emotion 3:   11 trades | Win rate: 54% | Expectancy: +0.31R
- Emotion 4–5:  9 trades | Win rate: 33% | Expectancy: −0.28R

## Time of Day Breakdown (Breakout, all conditions)
- 12:00–16:00 UTC: 18 trades | Win rate: 61%
- 20:00–00:00 UTC: 12 trades | Win rate: 42%

## Current Session
- Trades today: 2 | Today PnL: +1.1%
- Current streak: 2 wins

## Last 5 Similar Trades (Breakout, 15m)
1. W | +2.1R | Emotion: 2 | Followed plan: yes | Note: "clean breakout, held target"
2. L | −1.0R | Emotion: 4 | Followed plan: no  | Note: "FOMO entry, chased"
3. W | +1.6R | Emotion: 1 | Followed plan: yes | Note: ""
4. L | −0.8R | Emotion: 3 | Followed plan: yes | Note: "false breakout"
5. W | +2.4R | Emotion: 2 | Followed plan: yes | Note: "strong volume"
```

Rules for prompt construction:

- Aggregates always come before examples — LLM sees the pattern first
- Emotion breakdown is pre-sliced by the platform — LLM never counts rows
- Recent trades capped at 5–10, same setup type only, most recent first
- Exclude all-time raw history, trades from different setups, USD amounts
- Estimated token budget: ~400–600 tokens per call

---

## Weekly Review Workflow

Data without review is useless. A dedicated weekly review screen surfaces patterns.

**Weekly review screen shows:**

- All trades from the week grouped by setup type
- Win rate, expectancy, and adherence for the week vs. all-time
- Worst trades: what setup / emotion / time of day
- Best trades: what setup / emotion / time of day
- One required field: "What is one thing to change or reinforce next week?" (free text, saved to journal)

**Review cadence:**

- Weekly review: every Sunday (or manually triggered)
- Monthly review: auto-generated summary of last 4 weekly reviews

---

## Pre-Trade Checklist (template — evolves over time)

Before any trade is executed the user must check all boxes:

- [ ] I have a written thesis for this trade
- [ ] I know exactly where my stop is before entering
- [ ] I accept losing the risk amount I set
- [ ] My emotional state is ≤ 3 (or I acknowledge elevated emotion)
- [ ] I am not in a daily loss lock or consecutive loss lock
- [ ] This trade fits one of my defined setup types
- [ ] Position size was calculated by the platform, not guessed
