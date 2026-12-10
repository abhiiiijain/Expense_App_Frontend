export function isBillPaymentCashback(tx) {
  return Boolean(tx?.billCashbackOfExpenseId);
}

export function billCashbackByExpenseId(incomes = []) {
  const map = new Map();
  for (const row of incomes || []) {
    const paymentId = String(row?.billCashbackOfExpenseId || "");
    if (!paymentId) continue;
    map.set(paymentId, row);
  }
  return map;
}
