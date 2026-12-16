import { publicIncomes } from "./billPaymentCashback";
import { isInvestmentFunding } from "./investmentFunding";
import { linkedResaleExpenseId } from "./resaleSales";
import { isSpendRefund } from "./spendRefunds";

/** Incomes shown on the Income tab / search (hide synthetic cashback + investment funding). */
export function tabIncomes(incomes = []) {
  return publicIncomes(incomes).filter((tx) => !isInvestmentFunding(tx));
}

/**
 * Incomes that feed dashboard totals.
 * Skips refunds and investment funding; cost-basis sales use profit when present.
 */
export function countedIncomesForTotals(incomes = []) {
  const counted = [];
  for (const tx of tabIncomes(incomes)) {
    if (isSpendRefund(tx)) continue;
    if (linkedResaleExpenseId(tx)) {
      const profit = tx._profitAmount;
      counted.push(profit != null ? { ...tx, amount: profit } : tx);
    } else {
      counted.push(tx);
    }
  }
  return counted;
}
