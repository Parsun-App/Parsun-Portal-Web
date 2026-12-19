export function calculateAppliedBalance(
  amount: number,
  availableBalance: number,
  useBalance: boolean,
): number {
  if (!useBalance || availableBalance <= 0 || amount <= 0) return 0;
  return Math.min(availableBalance, amount);
}
