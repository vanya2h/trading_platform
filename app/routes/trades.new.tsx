import { useState } from 'react'
import { redirect, useFetcher, useLoaderData, Link } from 'react-router'
import { toDatetimeLocal } from '../lib/time'
import { getPrisma } from '../server/db.server'
import { Field, Input, Textarea, Select } from '../components/Field'
import type { Route } from './+types/trades.new'

// ─── Loader & Action ──────────────────────────────────────────────────────────

export async function loader() {
  const db = await getPrisma()
  const settings = await db.settings.findUnique({ where: { id: 'default' } })
  return { accountBalance: settings?.accountBalance ?? 0 }
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData()
  const db = await getPrisma()

  const tpRaw = form.get('takeProfitPrice')
  const tradeAt = form.get('tradeAt') ? new Date(String(form.get('tradeAt'))) : new Date()

  await db.trade.create({
    data: {
      tradeAt,
      thesis: String(form.get('thesis') ?? ''),
      setupType: String(form.get('setupType') ?? ''),
      timeframe: String(form.get('timeframe') ?? ''),
      marketCondition: String(form.get('marketCondition') ?? ''),
      emotionalStateEntry: parseInt(String(form.get('emotionalStateEntry'))) || 3,
      takeProfitPrice: tpRaw ? parseFloat(String(tpRaw)) || null : null,
      checklist: String(form.get('checklist') ?? '[]'),
      asset: String(form.get('asset') ?? ''),
      direction: String(form.get('direction') ?? 'long'),
      entryPrice: parseFloat(String(form.get('entryPrice'))) || 0,
      stopPrice: parseFloat(String(form.get('stopPrice'))) || 0,
      positionSize: parseFloat(String(form.get('positionSize'))) || 0,
      status: 'open',
      updatedAt: new Date(),
    },
  })

  return redirect('/')
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface PreTradeData {
  thesis: string
  setupType: string
  timeframe: string
  marketCondition: string
  emotionalStateEntry: string
}

interface ChecklistItem {
  label: string
  checked: boolean
}

interface EntryData {
  asset: string
  direction: 'long' | 'short'
  entryPrice: string
  stopPrice: string
  takeProfitPrice: string
  positionSize: string
  tradeAt: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: 'Setup matches my defined criteria', checked: false },
  { label: 'Risk % is within my limit', checked: false },
  { label: 'Stop loss is clearly defined', checked: false },
  { label: 'R:R is acceptable', checked: false },
  { label: 'No major news events imminent', checked: false },
]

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

// ─── Step 1 ───────────────────────────────────────────────────────────────────

function PreTradeStep({
  data,
  onChange,
  onNext,
}: {
  data: PreTradeData
  onChange: (patch: Partial<PreTradeData>) => void
  onNext: () => void
}) {
  const canProceed =
    data.thesis.trim() &&
    data.setupType.trim() &&
    data.timeframe &&
    data.marketCondition

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (canProceed) onNext()
      }}
      className="flex flex-col gap-5"
    >
      <Field label="Thesis" hint="Why are you taking this trade?">
        {(id) => (
          <Textarea
            id={id}
            value={data.thesis}
            onChange={(e) => onChange({ thesis: e.target.value })}
            placeholder="Price is at key support with volume divergence…"
            required
          />
        )}
      </Field>

      <Field label="Setup type">
        {(id) => (
          <Input
            id={id}
            value={data.setupType}
            onChange={(e) => onChange({ setupType: e.target.value })}
            placeholder="e.g. Break & retest, Orderblock, Wedge"
            required
          />
        )}
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Timeframe">
          {(id) => (
            <Select
              id={id}
              value={data.timeframe}
              onChange={(e) => onChange({ timeframe: e.target.value })}
              options={TIMEFRAME_OPTIONS}
              required
            />
          )}
        </Field>

        <Field label="Market condition">
          {(id) => (
            <Select
              id={id}
              value={data.marketCondition}
              onChange={(e) => onChange({ marketCondition: e.target.value })}
              options={CONDITION_OPTIONS}
              required
            />
          )}
        </Field>
      </div>

      <Field label="Emotional state">
        {(id) => (
          <Select
            id={id}
            value={data.emotionalStateEntry}
            onChange={(e) => onChange({ emotionalStateEntry: e.target.value })}
            options={EMOTION_OPTIONS}
          />
        )}
      </Field>

      <button
        type="submit"
        disabled={!canProceed}
        className="mt-2 rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Next: Checklist →
      </button>
    </form>
  )
}

// ─── Step 2 ───────────────────────────────────────────────────────────────────

function ChecklistStep({
  items,
  onChange,
  onNext,
  onBack,
}: {
  items: ChecklistItem[]
  onChange: (items: ChecklistItem[]) => void
  onNext: () => void
  onBack: () => void
}) {
  function toggle(index: number) {
    onChange(
      items.map((item, i) =>
        i === index ? { ...item, checked: !item.checked } : item,
      ),
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-zinc-400">
        Review each item before entering. No enforcement — just honest
        assessment.
      </p>

      <div className="flex flex-col gap-3">
        {items.map((item, i) => (
          <label key={i} className="flex items-start gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={item.checked}
              onChange={() => toggle(i)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-600 bg-zinc-900 accent-zinc-100"
            />
            <span
              className={`text-sm leading-relaxed transition-colors ${item.checked ? 'text-zinc-100' : 'text-zinc-400 group-hover:text-zinc-300'}`}
            >
              {item.label}
            </span>
          </label>
        ))}
      </div>

      <div className="flex gap-3 mt-2">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 rounded-md border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-900 transition-colors"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex-1 rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white transition-colors"
        >
          Next: Entry →
        </button>
      </div>
    </div>
  )
}

// ─── Step 3 ───────────────────────────────────────────────────────────────────

function EntryStep({
  data,
  onChange,
  onSubmit,
  onBack,
  loading,
  accountBalance,
}: {
  data: EntryData
  onChange: (patch: Partial<EntryData>) => void
  onSubmit: () => void
  onBack: () => void
  loading: boolean
  accountBalance: number
}) {
  const entry = parseFloat(data.entryPrice)
  const stop = parseFloat(data.stopPrice)
  const tp = parseFloat(data.takeProfitPrice)
  const size = parseFloat(data.positionSize)

  const riskPerUnit =
    !isNaN(entry) && !isNaN(stop) ? Math.abs(entry - stop) : null
  const rewardPerUnit =
    riskPerUnit !== null && !isNaN(tp) ? Math.abs(tp - entry) : null
  const plannedRR =
    rewardPerUnit !== null && riskPerUnit! > 0
      ? rewardPerUnit / riskPerUnit!
      : null
  const dollarRisk =
    riskPerUnit !== null && !isNaN(size) ? riskPerUnit * size : null
  const riskPercent =
    dollarRisk !== null && accountBalance > 0
      ? (dollarRisk / accountBalance) * 100
      : null

  const canSubmit =
    data.asset.trim() && data.entryPrice && data.stopPrice && data.positionSize

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (canSubmit) onSubmit()
      }}
      className="flex flex-col gap-5"
    >
      <div className="grid grid-cols-2 gap-4">
        <Field label="Asset">
          {(id) => (
            <Input
              id={id}
              value={data.asset}
              onChange={(e) =>
                onChange({ asset: e.target.value.toUpperCase() })
              }
              placeholder="BTC, ETH, SOL…"
              required
            />
          )}
        </Field>

        <Field label="Direction">
          {(id) => (
            <Select
              id={id}
              value={data.direction}
              onChange={(e) =>
                onChange({ direction: e.target.value as 'long' | 'short' })
              }
              options={[
                { value: 'long', label: 'Long' },
                { value: 'short', label: 'Short' },
              ]}
            />
          )}
        </Field>
      </div>

      <Field label="Trade time">
        {(id) => (
          <Input
            id={id}
            type="datetime-local"
            value={data.tradeAt}
            onChange={(e) => onChange({ tradeAt: e.target.value })}
            required
          />
        )}
      </Field>

      <div className="grid grid-cols-3 gap-4">
        <Field label="Entry price">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={data.entryPrice}
              onChange={(e) => onChange({ entryPrice: e.target.value })}
              placeholder="0.00"
              required
            />
          )}
        </Field>

        <Field label="Stop price">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={data.stopPrice}
              onChange={(e) => onChange({ stopPrice: e.target.value })}
              placeholder="0.00"
              required
            />
          )}
        </Field>

        <Field label="Take profit">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={data.takeProfitPrice}
              onChange={(e) => onChange({ takeProfitPrice: e.target.value })}
              placeholder="0.00"
            />
          )}
        </Field>
      </div>

      <Field label="Position size" hint="Units / contracts">
        {(id) => (
          <Input
            id={id}
            type="number"
            min="0"
            step="any"
            value={data.positionSize}
            onChange={(e) => onChange({ positionSize: e.target.value })}
            placeholder="0.00"
            required
          />
        )}
      </Field>

      {dollarRisk !== null && (
        <div className="rounded-md bg-zinc-900 border border-zinc-800 px-4 py-3 text-sm text-zinc-400 flex items-center justify-between gap-4">
          <span className="flex gap-4 flex-wrap">
            <span>
              Dollar risk:{' '}
              <span className="font-mono text-zinc-200">${dollarRisk.toFixed(2)}</span>
            </span>
            {plannedRR !== null && (
              <span>
                R:R:{' '}
                <span className={`font-mono font-medium ${plannedRR >= 2 ? 'text-emerald-400' : plannedRR >= 1 ? 'text-amber-400' : 'text-red-400'}`}>
                  {plannedRR.toFixed(2)}R
                </span>
              </span>
            )}
          </span>
          {riskPercent !== null ? (
            <span
              className={`font-mono font-medium shrink-0 ${riskPercent > 2 ? 'text-red-400' : riskPercent > 1 ? 'text-amber-400' : 'text-emerald-400'}`}
            >
              {riskPercent.toFixed(2)}%
            </span>
          ) : (
            <span className="text-zinc-600 text-xs shrink-0">
              Set balance in Settings to see %
            </span>
          )}
        </div>
      )}

      <div className="flex gap-3 mt-2">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 rounded-md border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-900 transition-colors"
        >
          ← Back
        </button>
        <button
          type="submit"
          disabled={!canSubmit || loading}
          className="flex-1 rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? 'Saving…' : 'Log Trade'}
        </button>
      </div>
    </form>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const STEPS = ['Pre-trade', 'Checklist', 'Entry'] as const

export default function NewTrade() {
  const { accountBalance } = useLoaderData<typeof loader>()
  const fetcher = useFetcher()
  const loading = fetcher.state === 'submitting'

  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [preTrade, setPreTrade] = useState<PreTradeData>({
    thesis: '',
    setupType: '',
    timeframe: '',
    marketCondition: '',
    emotionalStateEntry: '3',
  })
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST)
  const [entry, setEntry] = useState<EntryData>({
    asset: '',
    direction: 'long',
    entryPrice: '',
    stopPrice: '',
    takeProfitPrice: '',
    positionSize: '',
    tradeAt: toDatetimeLocal(new Date()),
  })

  function handleSubmit() {
    const formData = new FormData()
    Object.entries(preTrade).forEach(([k, v]) => formData.append(k, v))
    formData.append('checklist', JSON.stringify(checklist))
    Object.entries(entry).forEach(([k, v]) => formData.append(k, v))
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
        <h1 className="text-sm font-medium text-zinc-100">New Trade</h1>
      </header>

      <main className="px-6 py-6 max-w-lg mx-auto">
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <div
                className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                  i === step
                    ? 'bg-zinc-100 text-zinc-900'
                    : i < step
                      ? 'bg-zinc-600 text-zinc-100'
                      : 'bg-zinc-800 text-zinc-500'
                }`}
              >
                {i + 1}
              </div>
              <span
                className={`text-sm ${i === step ? 'text-zinc-100' : 'text-zinc-500'}`}
              >
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <div className="h-px w-6 bg-zinc-800 mx-1" />
              )}
            </div>
          ))}
        </div>

        {step === 0 && (
          <PreTradeStep
            data={preTrade}
            onChange={(p) => setPreTrade((prev) => ({ ...prev, ...p }))}
            onNext={() => setStep(1)}
          />
        )}
        {step === 1 && (
          <ChecklistStep
            items={checklist}
            onChange={setChecklist}
            onNext={() => setStep(2)}
            onBack={() => setStep(0)}
          />
        )}
        {step === 2 && (
          <EntryStep
            data={entry}
            onChange={(p) => setEntry((prev) => ({ ...prev, ...p }))}
            onSubmit={handleSubmit}
            onBack={() => setStep(1)}
            loading={loading}
            accountBalance={accountBalance}
          />
        )}
      </main>
    </div>
  )
}
