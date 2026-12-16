/** Outside money parked for investments — wallet yes, income totals no. */
export const INVESTMENT_FUNDING_SUBCATEGORY = "Investment funding";

export function isInvestmentFunding(tx) {
  return tx?.subcategory === INVESTMENT_FUNDING_SUBCATEGORY;
}
