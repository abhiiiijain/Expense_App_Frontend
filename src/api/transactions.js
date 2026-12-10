import { apiClient } from "./client";
import { roundMoney } from "../utils/sanitizeAmount";

function txPayload(transaction) {
  const {
    title,
    amount,
    category,
    subcategory,
    icon,
    date,
    accountId,
    settlesAccountId,
    refundOfExpenseId,
    resaleOfExpenseId,
    paymentCashback,
  } = transaction;
  const cashback =
    paymentCashback !== undefined && paymentCashback !== null && paymentCashback !== ""
      ? roundMoney(paymentCashback)
      : undefined;
  return {
    title,
    amount,
    category,
    subcategory,
    icon,
    date,
    accountId,
    ...(settlesAccountId ? { settlesAccountId } : {}),
    ...(refundOfExpenseId ? { refundOfExpenseId } : {}),
    ...(resaleOfExpenseId ? { resaleOfExpenseId } : {}),
    ...(cashback !== undefined && cashback !== null ? { paymentCashback: cashback } : {}),
  };
}

function withQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchDashboardStamp() {
  const { data } = await apiClient.get("transactions/sync");
  return data.stamp;
}

export async function fetchMonthTransactions({ monthKey, accountId } = {}) {
  const { data } = await apiClient.get(
    `transactions${withQuery({
      monthKey,
      accountId: accountId && accountId !== "all" ? accountId : undefined,
    })}`
  );
  return data;
}

export async function searchTransactions(query, { monthKey, accountId } = {}) {
  const { data } = await apiClient.get(
    `transactions${withQuery({
      q: query,
      monthKey,
      accountId: accountId && accountId !== "all" ? accountId : undefined,
    })}`
  );
  return {
    expenses: data.expenses || [],
    incomes: data.incomes || [],
    transfers: data.transfers || [],
    truncated: Boolean(data.truncated),
  };
}

export async function fetchTransactionsRange({ from, to, accountId } = {}) {
  const { data } = await apiClient.get(
    `transactions${withQuery({
      from,
      to,
      accountId: accountId && accountId !== "all" ? accountId : undefined,
    })}`
  );
  return {
    expenses: data.expenses || [],
  };
}

export async function fetchSpendingStats({ accountId } = {}) {
  const { data } = await apiClient.get(
    `transactions/stats${withQuery({
      accountId: accountId && accountId !== "all" ? accountId : undefined,
    })}`
  );
  return data;
}

export async function createTransaction(transaction) {
  const endpoint = transaction.type === "income" ? "add-income" : "add-expense";
  const { data } = await apiClient.post(endpoint, txPayload(transaction));
  return data;
}

export async function updateTransaction(type, id, transaction) {
  const endpoint = type === "income" ? `update-income/${id}` : `update-expense/${id}`;
  const { data } = await apiClient.put(endpoint, txPayload(transaction));
  return data;
}

export async function deleteTransaction(type, id) {
  const endpoint = type === "income" ? `delete-income/${id}` : `delete-expense/${id}`;
  await apiClient.delete(endpoint);
}

