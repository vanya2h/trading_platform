/** Compute R-multiple at trade close */
export function computePnlR(
  direction: string,
  entryPrice: number,
  stopPrice: number,
  exitPrice: number,
): number {
  const riskPerUnit = Math.abs(entryPrice - stopPrice)
  if (riskPerUnit === 0) return 0
  const pnlPerUnit =
    direction === 'long' ? exitPrice - entryPrice : entryPrice - exitPrice
  return pnlPerUnit / riskPerUnit
}
