import { redirect, useLoaderData, useFetcher, Link } from 'react-router'
import { toDatetimeLocal } from '../lib/time'
import { getPrisma } from '../server/db.server'
import { Field, Input, Textarea, Select } from '../components/Field'
import type { Route } from './+types/trades.$id.edit'

// ─── Loader & Action ──────────────────────────────────────────────────────────

export async function loader({ params }: Route.LoaderArgs) {
  const db = await getPrisma()
  const [trade, settings] = await Promise.all([
    db.trade.findUnique({ where: { id: params.id } }),
    db.settings.findUnique({ where: { id: 'default' } }),
  ])
  if (!trade) throw new Response('Not Found', { status: 404 })
  return { trade, accountBalance: settings?.accountBalance ?? 0 }
}

export async function action({ request, params }: Route.ActionArgs) {
  const form = await request.formData()
  const db = await getPrisma()

  const status = String(form.get('status') ?? 'open')
  const tpRaw = form.get('takeProfitPrice')
  const tradeAt = form.get('tradeAt') ? new Date(String(form.get('tradeAt'))) : undefined

  await db.trade.update({
    where: { id: params.id },
    data: {
      ...(tradeAt && { tradeAt }),
      // Pre-trade
      thesis: String(form.get('thesis') ?? ''),
      setupType: String(form.get('setupType') ?? ''),
      timeframe: String(form.get('timeframe') ?? ''),
      marketCondition: String(form.get('marketCondition') ?? ''),
      emotionalStateEntry: parseInt(String(form.get('emotionalStateEntry'))) || 3,
      // Entry
      asset: String(form.get('asset') ?? ''),
      direction: String(form.get('direction') ?? 'long'),
      entryPrice: parseFloat(String(form.get('entryPrice'))) || 0,
      stopPrice: parseFloat(String(form.get('stopPrice'))) || 0,
      takeProfitPrice: tpRaw ? parseFloat(String(tpRaw)) || null : null,
      positionSize: parseFloat(String(form.get('positionSize'))) || 0,
      // Exit (only if closed)
      ...(status === 'closed' && {
        exitPrice: parseFloat(String(form.get('exitPrice'))) || null,
        exitReason: String(form.get('exitReason') ?? ''),
        followedPlan: form.get('followedPlan') === 'yes',
        emotionalStateExit: parseInt(String(form.get('emotionalStateExit'))) || null,
        notes: String(form.get('notes') ?? ''),
      }),
      updatedAt: new Date(),
    },
  })

  return redirect('/')
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TIMEFRAME_OPTIONS = [
  { value: '', label: 'Select timeframe' },
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '1h', label: '1h' },
  { value: '4h', label: '4h' },
  { value: '1d', label: '1D' },
  { value: '1w', label: '1W' },
]

const CONDITION_OPTIONS = [
  { value: '', label: 'Select condition' },
  { value: 'trending', label: 'Trending' },
  { value: 'ranging', label: 'Ranging' },
  { value: 'breakout', label: 'Breakout' },
  { value: 'reversal', label: 'Reversal' },
  { value: 'volatile', label: 'Volatile' },
]

const EMOTION_OPTIONS = [
  { value: '1', label: '1 — Very calm' },
  { value: '2', label: '2 — Calm' },
  { value: '3', label: '3 — Neutral' },
  { value: '4', label: '4 — Anxious' },
  { value: '5', label: '5 — Very anxious / FOMO' },
]

const EXIT_REASON_OPTIONS = [
  { value: '', label: 'Select reason' },
  { value: 'tp_hit', label: 'Take profit hit' },
  { value: 'sl_hit', label: 'Stop loss hit' },
  { value: 'manual_tp', label: 'Manual close — profit' },
  { value: 'manual_sl', label: 'Manual close — loss' },
  { value: 'be', label: 'Closed at breakeven' },
  { value: 'invalidation', label: 'Setup invalidated' },
  { value: 'other', label: 'Other' },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function EditTrade() {
  const { trade, accountBalance } = useLoaderData<typeof loader>()
  const fetcher = useFetcher()
  const loading = fetcher.state === 'submitting'

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center gap-4">
        <Link to="/" className="text-zinc-500 hover:text-zinc-100 text-sm transition-colors">
          ← Journal
        </Link>
        <span className="text-zinc-700">·</span>
        <h1 className="text-sm font-medium text-zinc-100">
          Edit — {trade.asset} {trade.direction.toUpperCase()}
        </h1>
      </header>

      <main className="px-6 py-6 max-w-lg mx-auto">
        <fetcher.Form method="post" className="flex flex-col gap-6">
          <input type="hidden" name="status" value={trade.status} />

          {/* Pre-trade */}
          <section className="flex flex-col gap-4">
            <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Pre-trade</h2>

            <Field label="Thesis">
              {(id) => (
                <Textarea
                  id={id}
                  name="thesis"
                  defaultValue={trade.thesis}
                  placeholder="Why did you take this trade?"
                />
              )}
            </Field>

            <Field label="Setup type">
              {(id) => (
                <Input
                  id={id}
                  name="setupType"
                  defaultValue={trade.setupType}
                  placeholder="e.g. Break & retest"
                />
              )}
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Timeframe">
                {(id) => (
                  <Select
                    id={id}
                    name="timeframe"
                    defaultValue={trade.timeframe}
                    options={TIMEFRAME_OPTIONS}
                  />
                )}
              </Field>
              <Field label="Market condition">
                {(id) => (
                  <Select
                    id={id}
                    name="marketCondition"
                    defaultValue={trade.marketCondition}
                    options={CONDITION_OPTIONS}
                  />
                )}
              </Field>
            </div>

            <Field label="Emotional state (entry)">
              {(id) => (
                <Select
                  id={id}
                  name="emotionalStateEntry"
                  defaultValue={String(trade.emotionalStateEntry)}
                  options={EMOTION_OPTIONS}
                />
              )}
            </Field>
          </section>

          {/* Entry */}
          <section className="flex flex-col gap-4 pt-4 border-t border-zinc-800">
            <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Entry</h2>

            <Field label="Trade time">
              {(id) => (
                <Input
                  id={id}
                  name="tradeAt"
                  type="datetime-local"
                  defaultValue={toDatetimeLocal(trade.tradeAt)}
                />
              )}
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Asset">
                {(id) => (
                  <Input
                    id={id}
                    name="asset"
                    defaultValue={trade.asset}
                    placeholder="BTC, ETH…"
                  />
                )}
              </Field>
              <Field label="Direction">
                {(id) => (
                  <Select
                    id={id}
                    name="direction"
                    defaultValue={trade.direction}
                    options={[
                      { value: 'long', label: 'Long' },
                      { value: 'short', label: 'Short' },
                    ]}
                  />
                )}
              </Field>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <Field label="Entry price">
                {(id) => (
                  <Input
                    id={id}
                    name="entryPrice"
                    type="number"
                    step="any"
                    defaultValue={trade.entryPrice}
                  />
                )}
              </Field>
              <Field label="Stop price">
                {(id) => (
                  <Input
                    id={id}
                    name="stopPrice"
                    type="number"
                    step="any"
                    defaultValue={trade.stopPrice}
                  />
                )}
              </Field>
              <Field label="Take profit">
                {(id) => (
                  <Input
                    id={id}
                    name="takeProfitPrice"
                    type="number"
                    step="any"
                    defaultValue={trade.takeProfitPrice ?? ''}
                  />
                )}
              </Field>
              <Field label="Size">
                {(id) => (
                  <Input
                    id={id}
                    name="positionSize"
                    type="number"
                    step="any"
                    defaultValue={trade.positionSize}
                  />
                )}
              </Field>
            </div>

            {(() => {
              const riskPerUnit = Math.abs(trade.entryPrice - trade.stopPrice)
              const dollarRisk = trade.positionSize * riskPerUnit
              const riskPct = accountBalance > 0 ? (dollarRisk / accountBalance) * 100 : null
              const rr =
                trade.takeProfitPrice !== null && trade.takeProfitPrice !== undefined && riskPerUnit > 0
                  ? Math.abs(trade.takeProfitPrice - trade.entryPrice) / riskPerUnit
                  : null
              return (
                <div className="rounded-md bg-zinc-900 border border-zinc-800 px-4 py-3 text-sm text-zinc-400 flex items-center justify-between gap-4">
                  <span className="flex gap-4 flex-wrap">
                    <span>
                      Dollar risk:{' '}
                      <span className="font-mono text-zinc-200">${dollarRisk.toFixed(2)}</span>
                      <span className="text-zinc-600 text-xs ml-2">(recalculates on save)</span>
                    </span>
                    {rr !== null && (
                      <span>
                        R:R:{' '}
                        <span className={`font-mono font-medium ${rr >= 2 ? 'text-emerald-400' : rr >= 1 ? 'text-amber-400' : 'text-red-400'}`}>
                          {rr.toFixed(2)}R
                        </span>
                      </span>
                    )}
                  </span>
                  {riskPct !== null ? (
                    <span className={`font-mono font-medium shrink-0 ${riskPct > 2 ? 'text-red-400' : riskPct > 1 ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {riskPct.toFixed(2)}%
                    </span>
                  ) : (
                    <span className="text-zinc-600 text-xs shrink-0">Set balance in Settings</span>
                  )}
                </div>
              )
            })()}
          </section>

          {/* Exit — only shown for closed trades */}
          {trade.status === 'closed' && (
            <section className="flex flex-col gap-4 pt-4 border-t border-zinc-800">
              <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Exit</h2>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Exit price">
                  {(id) => (
                    <Input
                      id={id}
                      name="exitPrice"
                      type="number"
                      step="any"
                      defaultValue={trade.exitPrice ?? ''}
                    />
                  )}
                </Field>
                <Field label="Exit reason">
                  {(id) => (
                    <Select
                      id={id}
                      name="exitReason"
                      defaultValue={trade.exitReason ?? ''}
                      options={EXIT_REASON_OPTIONS}
                    />
                  )}
                </Field>
              </div>

              <Field label="Followed plan?">
                {(id) => (
                  <Select
                    id={id}
                    name="followedPlan"
                    defaultValue={trade.followedPlan === true ? 'yes' : 'no'}
                    options={[
                      { value: 'yes', label: 'Yes' },
                      { value: 'no', label: 'No' },
                    ]}
                  />
                )}
              </Field>

              <Field label="Emotional state (exit)">
                {(id) => (
                  <Select
                    id={id}
                    name="emotionalStateExit"
                    defaultValue={String(trade.emotionalStateExit ?? 3)}
                    options={EMOTION_OPTIONS}
                  />
                )}
              </Field>

              <Field label="Notes">
                {(id) => (
                  <Textarea
                    id={id}
                    name="notes"
                    defaultValue={trade.notes ?? ''}
                    placeholder="What happened?"
                  />
                )}
              </Field>
            </section>
          )}

          <div className="flex gap-3 pt-2">
            <Link
              to="/"
              className="flex-1 rounded-md border border-zinc-700 px-4 py-2.5 text-sm text-center text-zinc-300 hover:bg-zinc-900 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </fetcher.Form>
      </main>
    </div>
  )
}
