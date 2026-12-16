export const BILL_CASHBACK_EDIT_HINT =
  "Edit cashback from the card bill payment";

export function isBillPaymentCashback(tx) {
  return Boolean(tx?.billCashbackOfExpenseId);
}

export function publicIncomes(incomes = []) {
  return (incomes || []).filter((tx) => !isBillPaymentCashback(tx));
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
