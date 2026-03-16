import { useState } from "react";
import { Link, useLoaderData } from "react-router";
import { AppHeader } from "../components/AppHeader";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { getPrisma } from "../server/db.server";
import type { Trade } from "@prisma/client";
import { timeAgo } from "../lib/time";

export async function loader() {
  const db = await getPrisma();
  const [trades, settings] = await Promise.all([
    db.trade.findMany({ orderBy: { tradeAt: "desc" } }),
    db.settings.findUnique({ where: { id: "default" } }),
  ]);
  return { trades, accountBalance: settings?.accountBalance ?? 0 };
}

function calcRR(trade: Trade): number | null {
  if (!trade.takeProfitPrice) return null;
  const risk = Math.abs(trade.entryPrice - trade.stopPrice);
  if (risk === 0) return null;
  return Math.abs(trade.takeProfitPrice - trade.entryPrice) / risk;
}

function calcRiskPercent(trade: Trade, accountBalance: number): number | null {
  if (accountBalance <= 0) return null;
  const dollarRisk = trade.positionSize * Math.abs(trade.entryPrice - trade.stopPrice);
  return (dollarRisk / accountBalance) * 100;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function ResultBadge({ trade }: { trade: Trade }) {
  if (trade.status === "open") {
    return <span className="rounded px-2 py-0.5 text-xs font-medium bg-zinc-400 text-zinc-900">Open</span>;
  }
  const win = (trade.pnlR ?? 0) > 0;
  return (
    <span
      className={`rounded px-2 py-0.5 text-xs font-medium ${win ? "bg-emerald-900 text-emerald-300" : "bg-red-900 text-red-300"}`}
    >
      {win ? "W" : "L"}
    </span>
  );
}

function PnlCell({ trade }: { trade: Trade }) {
  if (trade.status === "open") return <span className="text-zinc-500">—</span>;
  const r = trade.pnlR ?? 0;
  const color = r > 0 ? "text-emerald-400" : "text-red-400";
  return (
    <span className={`font-mono text-sm ${color}`}>
      {r > 0 ? "+" : ""}
      {r.toFixed(2)}R
    </span>
  );
}

// ─── Detail row ───────────────────────────────────────────────────────────────

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-zinc-500">{label}</span>
      <span className="text-sm text-zinc-200">{value || "—"}</span>
    </div>
  );
}

// ─── Trade detail dialog ──────────────────────────────────────────────────────

function TradeDetailDialog({ trade, accountBalance }: { trade: Trade; accountBalance: number }) {
  const checklist: { label: string; checked: boolean }[] = (() => {
    try {
      return JSON.parse(trade.checklist);
    } catch {
      return [];
    }
  })();

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" />
      <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl focus:outline-none">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <Dialog.Title className="text-base font-semibold text-zinc-100">{trade.asset || "Trade"}</Dialog.Title>
            <span
              className={`font-mono text-xs font-medium ${trade.direction === "long" ? "text-emerald-400" : "text-red-400"}`}
            >
              {trade.direction.toUpperCase()}
            </span>
            <ResultBadge trade={trade} />
          </div>
          <div className="flex items-center gap-3">
            <Link
              to={`/trades/${trade.id}/edit`}
              className="text-xs text-zinc-400 hover:text-zinc-100 underline underline-offset-2 transition-colors"
            >
              Edit
            </Link>
            <Dialog.Close className="text-zinc-500 hover:text-zinc-100 transition-colors text-lg leading-none">
              ✕
            </Dialog.Close>
          </div>
        </div>

        {/* Thesis */}
        {trade.thesis && (
          <div className="mb-5 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
            <p className="text-xs text-zinc-500 mb-1">Thesis</p>
            <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">{trade.thesis}</p>
          </div>
        )}

        {/* Pre-trade grid */}
        <div className="grid grid-cols-3 gap-4 mb-5">
          <DetailRow label="Setup" value={trade.setupType} />
          <DetailRow label="Timeframe" value={trade.timeframe} />
          <DetailRow label="Condition" value={trade.marketCondition} />
          <DetailRow
            label="Risk %"
            value={
              calcRiskPercent(trade, accountBalance) !== null
                ? `${calcRiskPercent(trade, accountBalance)!.toFixed(2)}%`
                : null
            }
          />
          <DetailRow label="Emotion (entry)" value={trade.emotionalStateEntry} />
        </div>

        {/* Entry */}
        <div className="grid grid-cols-3 gap-4 mb-5 pt-4 border-t border-zinc-800">
          <DetailRow label="Entry" value={<span className="font-mono">{trade.entryPrice}</span>} />
          <DetailRow label="Stop" value={<span className="font-mono">{trade.stopPrice}</span>} />
          <DetailRow
            label="Take profit"
            value={trade.takeProfitPrice ? <span className="font-mono">{trade.takeProfitPrice}</span> : null}
          />
          <DetailRow label="Size" value={<span className="font-mono">{trade.positionSize}</span>} />
          <DetailRow label="R:R" value={calcRR(trade) !== null ? `${calcRR(trade)!.toFixed(2)}R` : null} />
        </div>

        {/* Exit (if closed) */}
        {trade.status === "closed" && (
          <div className="grid grid-cols-3 gap-4 mb-5 pt-4 border-t border-zinc-800">
            <DetailRow label="Exit" value={<span className="font-mono">{trade.exitPrice}</span>} />
            <DetailRow label="PnL" value={<PnlCell trade={trade} />} />
            <DetailRow label="Exit reason" value={trade.exitReason} />
            <DetailRow
              label="Followed plan"
              value={trade.followedPlan === true ? "Yes" : trade.followedPlan === false ? "No" : null}
            />
            <DetailRow label="Emotion (exit)" value={trade.emotionalStateExit} />
          </div>
        )}

        {/* Notes */}
        {trade.notes && (
          <div className="pt-4 border-t border-zinc-800">
            <p className="text-xs text-zinc-500 mb-1">Notes</p>
            <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{trade.notes}</p>
          </div>
        )}

        {/* Checklist */}
        {checklist.length > 0 && (
          <div className="pt-4 border-t border-zinc-800 mt-4">
            <p className="text-xs text-zinc-500 mb-2">Checklist</p>
            <div className="flex flex-col gap-1.5">
              {checklist.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className={`text-xs ${item.checked ? "text-emerald-400" : "text-zinc-600"}`}>
                    {item.checked ? "✓" : "○"}
                  </span>
                  <span className={`text-sm ${item.checked ? "text-zinc-300" : "text-zinc-500"}`}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Dialog.Content>
    </Dialog.Portal>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const { trades, accountBalance } = useLoaderData<typeof loader>();
  const [selected, setSelected] = useState<Trade | null>(null);

  return (
    <Dialog.Root
      open={selected !== null}
      onOpenChange={(open) => {
        if (!open) setSelected(null);
      }}
    >
      <div className="min-h-screen bg-zinc-950">
        <AppHeader />

        <main className="px-6 py-6 max-w-5xl mx-auto">
          {trades.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
              <p className="text-zinc-400">No trades yet.</p>
              <Link to="/trades/new" className="text-sm text-zinc-300 underline underline-offset-2 hover:text-white">
                Log your first trade
              </Link>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-zinc-800">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-left text-zinc-500">
                    <th className="px-4 py-3 font-medium">Time</th>
                    <th className="px-4 py-3 font-medium">Asset</th>
                    <th className="px-4 py-3 font-medium">Setup</th>
                    <th className="px-4 py-3 font-medium">Dir</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">R:R</th>
                    <th className="px-4 py-3 font-medium">Risk %</th>
                    <th className="px-4 py-3 font-medium">PnL (R)</th>
                    <th className="px-4 py-3 font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((t) => (
                    <tr
                      key={t.id}
                      className="border-b border-zinc-800 last:border-0 hover:bg-zinc-900 transition-colors"
                    >
                      <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{timeAgo(t.tradeAt)}</td>
                      <td className="px-4 py-3 font-medium text-zinc-100">{t.asset || "—"}</td>
                      <td className="px-4 py-3 text-zinc-400">{t.setupType || "—"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono text-xs ${t.direction === "long" ? "text-emerald-400" : "text-red-400"}`}
                        >
                          {t.direction.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <ResultBadge trade={t} />
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-zinc-400">
                        {(() => {
                          const r = calcRR(t);
                          return r !== null ? `${r.toFixed(2)}R` : "—";
                        })()}
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-zinc-400">
                        {(() => {
                          const r = calcRiskPercent(t, accountBalance);
                          return r !== null ? `${r.toFixed(2)}%` : "—";
                        })()}
                      </td>
                      <td className="px-4 py-3">
                        <PnlCell trade={t} />
                      </td>
                      <td className="px-4 py-3">
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <button className="text-zinc-500 hover:text-zinc-100 transition-colors px-1 rounded">
                              ···
                            </button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content
                              align="end"
                              className="z-50 min-w-30 rounded-md border border-zinc-800 bg-zinc-900 p-1 shadow-lg"
                            >
                              <Dialog.Trigger asChild>
                                <DropdownMenu.Item
                                  onSelect={() => setSelected(t)}
                                  className="flex cursor-pointer select-none items-center rounded px-3 py-1.5 text-sm text-zinc-300 outline-none hover:bg-zinc-800 hover:text-zinc-100"
                                >
                                  Details
                                </DropdownMenu.Item>
                              </Dialog.Trigger>
                              <DropdownMenu.Item asChild>
                                <Link
                                  to={`/trades/${t.id}/edit`}
                                  className="flex cursor-pointer select-none items-center rounded px-3 py-1.5 text-sm text-zinc-300 outline-none hover:bg-zinc-800 hover:text-zinc-100"
                                >
                                  Edit
                                </Link>
                              </DropdownMenu.Item>
                              {t.status === "open" && (
                                <DropdownMenu.Item asChild>
                                  <Link
                                    to={`/trades/${t.id}/close`}
                                    className="flex cursor-pointer select-none items-center rounded px-3 py-1.5 text-sm text-zinc-300 outline-none hover:bg-zinc-800 hover:text-zinc-100"
                                  >
                                    Close
                                  </Link>
                                </DropdownMenu.Item>
                              )}
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {selected && <TradeDetailDialog trade={selected} accountBalance={accountBalance} />}
    </Dialog.Root>
  );
}
