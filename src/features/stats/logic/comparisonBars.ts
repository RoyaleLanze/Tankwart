// Bar lengths of the month comparison in the home hero: both bars are measured against the
// larger of the two amounts, so the longer one fills the track and the other is in proportion.

/** Share (0–1) of the track a bar fills; 0 when there is nothing to compare against. */
export function barWidthRatio(amount: number, maxAmount: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(maxAmount) || maxAmount <= 0) return 0;
  return Math.min(Math.max(amount / maxAmount, 0), 1);
}
