import { RESALE_INVENTORY_SUBCATEGORY, STOCKS_SUBCATEGORY } from "./consumption";

export const RESALE_INCOME_CATEGORY = "Business & Freelance";
export const RESALE_INCOME_SUBCATEGORY = "Resale";
export const CAPITAL_GAINS_CATEGORY = "Investments";
export const CAPITAL_GAINS_SUBCATEGORY = "Capital Gains";

export function isResaleIncome(tx) {
  return tx?.subcategory === RESALE_INCOME_SUBCATEGORY;
}

export function isCapitalGainsIncome(tx) {
  return tx?.subcategory === CAPITAL_GAINS_SUBCATEGORY;
}

/** Income types that recover cost from a linked purchase lot. */
export function isCostBasisIncome(tx) {
  return isResaleIncome(tx) || isCapitalGainsIncome(tx);
}

export function linkedResaleExpenseId(tx) {
  return tx?.resaleOfExpenseId ? String(tx.resaleOfExpenseId) : "";
}

export function lotSubcategoryForIncome(incomeSubcategory) {
  if (incomeSubcategory === RESALE_INCOME_SUBCATEGORY) return RESALE_INVENTORY_SUBCATEGORY;
  if (incomeSubcategory === CAPITAL_GAINS_SUBCATEGORY) return STOCKS_SUBCATEGORY;
  return null;
}

export function lotsForIncomeSubcategory(lots = [], incomeSubcategory) {
  const lotSub = lotSubcategoryForIncome(incomeSubcategory);
  if (!lotSub) return [];
  return (lots || []).filter((lot) => lot?.subcategory === lotSub);
}
