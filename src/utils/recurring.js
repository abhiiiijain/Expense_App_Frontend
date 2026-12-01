import { getMonthKey } from "./dateHelpers";

const RECURRING_EXPENSE_SUBCATEGORIES = {
  "Mutual Funds": "Savings & Investments",
  Subscriptions: "Entertainment",
  "Cloud & Hosting": "Education & Work",
};

const RECURRING_INCOME_SUBCATEGORIES = {
  "Monthly Salary": "Salary",
  Commission: "Business & Freelance",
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

/** Due on/after dueDay this calendar month and not yet fulfilled. */
function isRecurringDue(row, today = new Date()) {
  if (!row || row.active === false) return false;
  const dueDay = Number(row.dueDay);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28) return false;
  if (today.getDate() < dueDay) return false;
  const monthKey = getMonthKey(today);
  return String(row.lastFulfilledMonthKey || "") !== monthKey;
}

export function dueRecurringItems(recurringList, today = new Date()) {
  return (recurringList || []).filter((row) => isRecurringDue(row, today));
}

export function recurringKindLabel(item, { short = false } = {}) {
  const subcategory = String(item?.subcategory || "");
  if (item?.type === "income") {
    if (subcategory === "Commission") return short ? "commission" : "Commission";
    return short ? "salary" : "Salary";
  }
  const isSub =
    subcategory === "Subscriptions" || subcategory === "Cloud & Hosting";
  if (short) return isSub ? "subscription" : "investment / SIP";
  return isSub ? "Subscription" : "SIP";
}
