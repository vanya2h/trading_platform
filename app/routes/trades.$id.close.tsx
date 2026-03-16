import { useState } from 'react'
import { redirect, useLoaderData, useFetcher, Link } from 'react-router'
import { getPrisma } from '../server/db.server'
import { computePnlR } from '../lib/pnl'
import { Field, Input, Textarea, Select } from '../components/Field'
import type { Route } from './+types/trades.$id.close'

// ─── Loader & Action ──────────────────────────────────────────────────────────

export async function loader({ params }: Route.LoaderArgs) {
  const db = await getPrisma()
  const trade = await db.trade.findUnique({ where: { id: params.id } })
  if (!trade || trade.status !== 'open') {
    throw new Response('Not Found', { status: 404 })
  }
  return { trade }
}

export async function action({ request, params }: Route.ActionArgs) {
  const form = await request.formData()
  const db = await getPrisma()

  const trade = await db.trade.findUniqueOrThrow({ where: { id: params.id } })
  const exitPrice = parseFloat(String(form.get('exitPrice')))
  const pnlR = computePnlR(
    trade.direction,
    trade.entryPrice,
    trade.stopPrice,
    exitPrice,
  )

  await db.trade.update({
    where: { id: params.id },
    data: {
      status: 'closed',
      exitPrice,
      exitReason: String(form.get('exitReason') ?? ''),
      followedPlan: form.get('followedPlan') === 'yes',
      emotionalStateExit: parseInt(String(form.get('emotionalStateExit'))) || 3,
      notes: String(form.get('notes') ?? ''),
      pnlR,
      updatedAt: new Date(),
    },
  })

  return redirect('/')
}

// ─── Constants ────────────────────────────────────────────────────────────────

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

const EMOTION_OPTIONS = [
  { value: '1', label: '1 — Very calm' },
  { value: '2', label: '2 — Calm' },
  { value: '3', label: '3 — Neutral' },
  { value: '4', label: '4 — Anxious / relieved' },
  { value: '5', label: '5 — Very emotional' },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CloseTrade() {
  const { trade } = useLoaderData<typeof loader>()
  const fetcher = useFetcher()
  const loading = fetcher.state === 'submitting'

  const [exitPrice, setExitPrice] = useState('')
  const [exitReason, setExitReason] = useState('')
  const [followedPlan, setFollowedPlan] = useState<'yes' | 'no' | 'partial'>('yes')
  const [emotionalStateExit, setEmotionalStateExit] = useState('3')
  const [notes, setNotes] = useState('')

  const exit = parseFloat(exitPrice)
  const pnlR = !isNaN(exit)
    ? computePnlR(trade.direction, trade.entryPrice, trade.stopPrice, exit)
    : null

  const canSubmit = exitPrice && exitReason

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    const formData = new FormData()
    formData.append('exitPrice', exitPrice)
    formData.append('exitReason', exitReason)
    formData.append('followedPlan', followedPlan)
    formData.append('emotionalStateExit', emotionalStateExit)
    formData.append('notes', notes)
    fetcher.submit(formData, { method: 'post' })
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center gap-4">
        <Link
          to="/"
          className="text-zinc-500 hover:text-zinc-100 text-sm transition-colors"
        >
          ← Journal
        </Link>
        <span className="text-zinc-700">·</span>
        <h1 className="text-sm font-medium text-zinc-100">Close Trade</h1>
      </header>

      <main className="px-6 py-6 max-w-lg mx-auto">
        <div className="mb-6 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-4 grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-zinc-500 text-xs mb-1">Asset</p>
            <p className="font-medium text-zinc-100">{trade.asset}</p>
          </div>
          <div>
            <p className="text-zinc-500 text-xs mb-1">Direction</p>
            <p
              className={`font-mono font-medium ${trade.direction === 'long' ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {trade.direction.toUpperCase()}
            </p>
          </div>
          <div>
            <p className="text-zinc-500 text-xs mb-1">Entry</p>
            <p className="font-mono text-zinc-100">{trade.entryPrice}</p>
          </div>
          <div>
            <p className="text-zinc-500 text-xs mb-1">Stop</p>
            <p className="font-mono text-zinc-100">{trade.stopPrice}</p>
          </div>
          <div>
            <p className="text-zinc-500 text-xs mb-1">Size</p>
            <p className="font-mono text-zinc-100">{trade.positionSize}</p>
          </div>
          <div>
            <p className="text-zinc-500 text-xs mb-1">Setup</p>
            <p className="text-zinc-300">{trade.setupType || '—'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Field label="Exit price">
            {(id) => (
              <Input
                id={id}
                type="number"
                min="0"
                step="any"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                placeholder="0.00"
                required
              />
            )}
          </Field>

          {pnlR !== null && (
            <div
              className={`rounded-md border px-4 py-3 text-sm font-mono ${
                pnlR > 0
                  ? 'border-emerald-800 bg-emerald-950 text-emerald-300'
                  : pnlR < 0
                    ? 'border-red-800 bg-red-950 text-red-300'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
              }`}
            >
              {pnlR > 0 ? '+' : ''}
              {pnlR.toFixed(2)}R
            </div>
          )}

          <Field label="Exit reason">
            {(id) => (
              <Select
                id={id}
                value={exitReason}
                onChange={(e) => setExitReason(e.target.value)}
                options={EXIT_REASON_OPTIONS}
                required
              />
            )}
          </Field>

          <Field label="Did you follow the plan?">
            {() => (
              <div className="flex gap-3">
                {(['yes', 'partial', 'no'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setFollowedPlan(v)}
                    className={`flex-1 rounded-md border py-2 text-sm capitalize transition-colors ${
                      followedPlan === v
                        ? 'border-zinc-400 bg-zinc-800 text-zinc-100'
                        : 'border-zinc-700 text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}
          </Field>

          <Field label="Emotional state at exit">
            {(id) => (
              <Select
                id={id}
                value={emotionalStateExit}
                onChange={(e) => setEmotionalStateExit(e.target.value)}
                options={EMOTION_OPTIONS}
              />
            )}
          </Field>

          <Field
            label="Notes"
            hint="What happened? What would you do differently?"
          >
            {(id) => (
              <Textarea
                id={id}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Exited early because…"
              />
            )}
          </Field>

          <button
            type="submit"
            disabled={!canSubmit || loading}
            className="mt-2 rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? 'Saving…' : 'Close Trade'}
          </button>
        </form>
      </main>
    </div>
  )
}
