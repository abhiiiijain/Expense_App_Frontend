import { isCardPaymentExpense } from "./creditCardPayments";

export const RESALE_INVENTORY_SUBCATEGORY = "Resale inventory";
export const STOCKS_SUBCATEGORY = "Stocks";

export function isResaleInventoryExpense(tx) {
  return tx?.subcategory === RESALE_INVENTORY_SUBCATEGORY;
}

export function isStocksExpense(tx) {
  return tx?.subcategory === STOCKS_SUBCATEGORY;
}

/** Personal spending. Card bills, resale lots, and stock buys are not Spent. */
export function isConsumptionExpense(tx) {
  return (
    !isCardPaymentExpense(tx) && !isResaleInventoryExpense(tx) && !isStocksExpense(tx)
  );
}
