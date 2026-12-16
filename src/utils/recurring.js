import { getMonthKey } from "./dateHelpers";

const RECURRING_EXPENSE_SUBCATEGORIES = {
  "Mutual Funds": "Savings & Investments",
  Subscriptions: "Entertainment",
  "Software & tools": "Education & Work",
};

const RECURRING_INCOME_SUBCATEGORIES = {
  "Monthly Salary": "Salary",
};

export function isRecurringEligible(tx) {
  if (!tx || tx.type === "transfer") return false;
  const sub = String(tx.subcategory || "");
  const cat = String(tx.category || "");
  const map =
    tx.type === "income" ? RECURRING_INCOME_SUBCATEGORIES : RECURRING_EXPENSE_SUBCATEGORIES;
  return Boolean(map[sub] && map[sub] === cat);
}

function normalizeRecurringTitle(title) {
  return String(title || "")
    .trim()
    .toLowerCase();
}

export function findMatchingRecurring(recurringList, { title, subcategory, accountId, type }) {
  const wantTitle = normalizeRecurringTitle(title);
  const wantSub = String(subcategory || "");
  const wantAccount = String(accountId || "");
  const wantType = type === "income" ? "income" : "expense";
  return (recurringList || []).find(
    (row) =>
      row.active !== false &&
      (row.type === "income" ? "income" : "expense") === wantType &&
      normalizeRecurringTitle(row.title) === wantTitle &&
      String(row.subcategory || "") === wantSub &&
      String(row.accountId || "") === wantAccount
  );
}

/**
 * Income: due any day in a month that hasn't been added/skipped yet.
 * Expense: due on/after dueDay that month, until fulfilled.
 */
function isRecurringDue(row, today = new Date()) {
  if (!row || row.active === false) return false;
  const monthKey = getMonthKey(today);
  if (String(row.lastFulfilledMonthKey || "") === monthKey) return false;

  if (row.type === "income") return true;

  const dueDay = Number(row.dueDay);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28) return false;
  return today.getDate() >= dueDay;
}

export function dueRecurringItems(recurringList, today = new Date()) {
  return (recurringList || [])
    .filter((row) => isRecurringDue(row, today))
    .sort((a, b) => {
      const ai = a.type === "income" ? 0 : 1;
      const bi = b.type === "income" ? 0 : 1;
      if (ai !== bi) return ai - bi;
      return Number(a.dueDay || 0) - Number(b.dueDay || 0);
    });
}

export function recurringKindLabel(item, { short = false } = {}) {
  const subcategory = String(item?.subcategory || "");
  if (item?.type === "income") {
    return short ? "salary" : "Salary";
  }
  const isSub =
    subcategory === "Subscriptions" || subcategory === "Software & tools";
  if (short) return isSub ? "subscription" : "investment / SIP";
  return isSub ? "Subscription" : "SIP";
}
