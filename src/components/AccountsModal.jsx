import { useEffect, useMemo, useState } from "react";
import ModalShell from "./ModalShell";
import { createAccount, deleteAccount, updateAccount } from "../api/accounts";
import { formatCurrency } from "../utils/formatCurrency";
import { formatAmountInput, sanitizeAmountInput, roundMoney } from "../utils/sanitizeAmount";
import { creditCycleForAccount, formatMonthDayOrdinal } from "../utils/dateHelpers";
import { toast } from "react-toastify";

const MONTH_DAYS = Array.from({ length: 28 }, (_, index) => index + 1);
const TYPE_ORDER = ["bank", "cash", "credit", "other"];

const TYPE_META = {
  bank: {
    label: "Bank",
    accent: "border-l-sage-600",
    panel: "bg-white dark:bg-slate-900/80",
    mark: "bg-sage-600 text-white",
    chip: "bg-sage-100 text-sage-800 dark:bg-sage-900/50 dark:text-sage-200",
    letter: "B",
  },
  cash: {
    label: "Cash",
    accent: "border-l-amber-500",
    panel: "bg-amber-50 dark:bg-amber-950/40",
    mark: "bg-amber-500 text-white",
    chip: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
    letter: "C",
  },
  credit: {
    label: "Credit cards",
    accent: "border-l-rose-500",
    panel: "bg-rose-50 dark:bg-rose-950/35",
    mark: "bg-rose-500 text-white",
    chip: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
    letter: "CC",
  },
  other: {
    label: "Wallets",
    accent: "border-l-sky-500",
    panel: "bg-sky-50 dark:bg-sky-950/35",
    mark: "bg-sky-600 text-white",
    chip: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
    letter: "W",
  },
};

function DaySelect({ label, value, onChange, required = false }) {
  return (
    <label className="block min-w-0">
      <span className="sw-label">{label}</span>
      <select
        className="sw-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
      >
        <option value="">{required ? "Select day" : "—"}</option>
        {MONTH_DAYS.map((day) => (
          <option key={day} value={day}>
            {formatMonthDayOrdinal(day)}
          </option>
        ))}
      </select>
    </label>
  );
}

function dueDayHint(statementDay, dueDay) {
  const statement = Number(statementDay);
  const due = Number(dueDay);
  if (!statement || !due) {
    return "Due is the same month as the statement if it falls after the bill day; otherwise the next month.";
  }
  if (due > statement) return "Due is the same calendar month as the statement.";
  return "Due is the next calendar month after the statement.";
}

function balanceSummary(account) {
  const balance = Number(account.balance) || 0;
  if (account.type === "credit") {
    if (balance < 0) {
      return {
        label: "Due",
        value: formatCurrency(-balance),
        tone: "text-rose-700 dark:text-rose-300",
      };
    }
    return {
      label: "Surplus",
      value: formatCurrency(balance),
      tone: "text-sage-700 dark:text-sage-300",
    };
  }
  return {
    label: "Balance",
    value: formatCurrency(balance),
    tone: balance < 0 ? "text-rose-700 dark:text-rose-300" : "text-ink",
  };
}

function metaLine(account, cycle) {
  if (account.type === "credit") {
    const parts = [];
    if (account.creditLimit) parts.push(`Limit ${formatCurrency(account.creditLimit)}`);
    if (cycle) {
      parts.push(`Bill ${formatMonthDayOrdinal(cycle.statementDay)}`);
      parts.push(`Due ${formatMonthDayOrdinal(cycle.dueDay)}`);
    }
    return parts.join(" · ") || "Set statement and due days";
  }
  return `Opening ${formatCurrency(account.openingBalance || 0)}`;
}

async function saveCycle(account, nextStatementDay, nextDueDay, onChanged) {
  try {
    await updateAccount(account.id, {
      statementDay: Number(nextStatementDay),
      dueDay: Number(nextDueDay),
    });
    await onChanged?.();
  } catch (error) {
    toast.error(error?.response?.data?.message || "Could not update card cycle");
  }
}

function AccountCard({
  account,
  expanded,
  onToggle,
  onChanged,
  onSetDefault,
  onRemove,
}) {
  const cycle = creditCycleForAccount(account);
  const isCredit = account.type === "credit";
  const meta = TYPE_META[account.type] || TYPE_META.other;
  const summary = balanceSummary(account);
  const [name, setName] = useState(account.name);
  const [opening, setOpening] = useState(
    formatAmountInput(isCredit ? 0 : account.openingBalance || 0)
  );
  const [due, setDue] = useState(
    isCredit && (account.openingBalance || 0) < 0
      ? formatAmountInput(-(account.openingBalance || 0))
      : ""
  );
  const [limit, setLimit] = useState(
    account.creditLimit != null ? formatAmountInput(account.creditLimit) : ""
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(account.name);
    setOpening(formatAmountInput(isCredit ? 0 : account.openingBalance || 0));
    setDue(
      isCredit && (account.openingBalance || 0) < 0
        ? formatAmountInput(-(account.openingBalance || 0))
        : ""
    );
    setLimit(account.creditLimit != null ? formatAmountInput(account.creditLimit) : "");
  }, [account, isCredit]);

  const saveDetails = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Account name is required");
      return;
    }
    try {
      setSaving(true);
      const payload = { name: trimmed };
      if (isCredit) {
        payload.openingBalance = due === "" ? 0 : -Math.abs(roundMoney(due) || 0);
        payload.creditLimit = limit === "" ? null : roundMoney(limit);
      } else {
        payload.openingBalance = opening === "" ? 0 : roundMoney(opening);
      }
      await updateAccount(account.id, payload);
      toast.success("Account updated", { position: "top-center" });
      await onChanged?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not update account");
    } finally {
      setSaving(false);
    }
  };

  return (
    <li
      className={`overflow-hidden rounded-xl border border-ink/10 border-l-[5px] ${meta.accent} ${meta.panel}`}
    >
      <button
        type="button"
        className="w-full text-left px-4 py-3.5 flex items-center gap-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold ${meta.mark}`}
          aria-hidden
        >
          {meta.letter}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-[15px] font-semibold text-ink truncate">{account.name}</h4>
            {account.isDefault && (
              <span className="inline-flex items-center rounded-md bg-sage-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Default
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-ink-muted truncate">{metaLine(account, cycle)}</p>
        </div>

        <div className="shrink-0 text-right">
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            {summary.label}
          </div>
          <div className={`text-base sm:text-lg font-semibold tabular-nums leading-tight ${summary.tone}`}>
            {summary.value}
          </div>
        </div>

        <span
          className={`text-ink-muted text-xs transition ${expanded ? "rotate-180" : ""}`}
          aria-hidden
        >
          ▾
        </span>
      </button>

      {expanded && (
        <div
          className="px-4 pb-4 pt-3 space-y-3 border-t"
          style={{ borderColor: "var(--sw-border)", background: "var(--sw-elevated)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Edit details
            </p>
            {!account.isDefault && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="text-xs font-medium text-sage-700 px-2.5 py-1.5 rounded-lg hover:bg-[var(--sw-muted-bg)]"
                  onClick={() => onSetDefault(account.id)}
                >
                  Make default
                </button>
                <button
                  type="button"
                  className="text-xs font-medium text-rose-700 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  onClick={() => onRemove(account)}
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          {isCredit ? (
            <>
              <label className="block min-w-0">
                <span className="sw-label">Account name</span>
                <input
                  className="sw-input font-medium"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-label="Account name"
                />
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block min-w-0">
                  <span className="sw-label">Current due</span>
                  <input
                    className="sw-input"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={due}
                    onChange={(event) => setDue(sanitizeAmountInput(event.target.value))}
                  />
                </label>
                <label className="block min-w-0">
                  <span className="sw-label">Credit limit</span>
                  <input
                    className="sw-input"
                    inputMode="decimal"
                    placeholder="Optional"
                    value={limit}
                    onChange={(event) => setLimit(sanitizeAmountInput(event.target.value))}
                  />
                </label>
                <DaySelect
                  label="Statement day"
                  value={cycle ? String(cycle.statementDay) : ""}
                  onChange={(day) =>
                    cycle && onChanged && saveCycle(account, day, cycle.dueDay, onChanged)
                  }
                  required
                />
                <DaySelect
                  label="Due day"
                  value={cycle ? String(cycle.dueDay) : ""}
                  onChange={(day) => cycle && saveCycle(account, cycle.statementDay, day, onChanged)}
                  required
                />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
              <label className="block min-w-0">
                <span className="sw-label">Account name</span>
                <input
                  className="sw-input font-medium"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-label="Account name"
                />
              </label>
              <label className="block min-w-0">
                <span className="sw-label">Opening balance</span>
                <input
                  className="sw-input"
                  inputMode="decimal"
                  value={opening}
                  onChange={(event) => setOpening(sanitizeAmountInput(event.target.value))}
                />
              </label>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              className="sw-btn-primary !w-auto !py-2 !px-4 !text-sm"
              disabled={saving}
              onClick={saveDetails}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              className="text-sm font-medium text-ink-muted px-3 py-2 rounded-xl hover:bg-[var(--sw-muted-bg)]"
              onClick={onToggle}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function AccountsModal({ open, onClose, accounts, onChanged }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("bank");
  const [opening, setOpening] = useState("");
  const [currentDue, setCurrentDue] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const [statementDay, setStatementDay] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  const grouped = useMemo(() => {
    const byType = Object.fromEntries(TYPE_ORDER.map((key) => [key, []]));
    for (const account of accounts || []) {
      const key = TYPE_ORDER.includes(account.type) ? account.type : "other";
      byType[key].push(account);
    }
    return TYPE_ORDER.map((key) => ({
      key,
      meta: TYPE_META[key],
      accounts: byType[key],
    })).filter((group) => group.accounts.length > 0);
  }, [accounts]);

  const totals = useMemo(() => {
    let cash = 0;
    let due = 0;
    for (const account of accounts || []) {
      const balance = Number(account.balance) || 0;
      if (account.type === "credit") {
        if (balance < 0) due += -balance;
      } else {
        cash += balance;
      }
    }
    return { cash, due, count: (accounts || []).length };
  }, [accounts]);

  useEffect(() => {
    if (open) {
      setName("");
      setType("bank");
      setOpening("");
      setCurrentDue("");
      setCreditLimit("");
      setStatementDay("");
      setDueDay("");
      setExpandedId(null);
      setShowAdd(false);
    }
  }, [open]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const isCredit = type === "credit";
      await createAccount({
        name,
        type,
        openingBalance: isCredit
          ? currentDue === ""
            ? 0
            : -Math.abs(roundMoney(currentDue) || 0)
          : opening === ""
            ? 0
            : roundMoney(opening),
        ...(isCredit
          ? {
              statementDay: Number(statementDay),
              dueDay: Number(dueDay),
              ...(creditLimit ? { creditLimit: roundMoney(creditLimit) } : {}),
            }
          : {}),
      });
      toast.success("Account added", { position: "top-center" });
      setName("");
      setOpening("");
      setCurrentDue("");
      setCreditLimit("");
      setStatementDay("");
      setDueDay("");
      setShowAdd(false);
      await onChanged?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not add account");
    } finally {
      setSaving(false);
    }
  };

  const setDefault = async (id) => {
    try {
      await updateAccount(id, { isDefault: true });
      await onChanged?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not update account");
    }
  };

  const remove = async (account) => {
    if (
      !window.confirm(
        `Delete ${account.name}? Transactions on this account stay, but you cannot add new ones here.`
      )
    ) {
      return;
    }
    try {
      await deleteAccount(account.id);
      toast.success("Account removed", { position: "top-center" });
      if (expandedId === account.id) setExpandedId(null);
      await onChanged?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not delete account");
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="accounts-title"
      maxWidth="4xl"
      variant="sheet"
    >
      <div
        className="px-5 sm:px-6 py-5"
        style={{
          borderBottom: "1px solid var(--sw-border)",
          background: "var(--sw-muted-bg)",
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="accounts-title" className="font-display text-xl font-semibold text-ink">
              Accounts
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              {totals.count} accounts · tap a row to edit
            </p>
          </div>
          <button
            type="button"
            className="shrink-0 sw-btn-primary !w-auto !min-w-[5.5rem] !py-2 !px-4 !text-sm"
            onClick={() => {
              setShowAdd((openAdd) => !openAdd);
              setExpandedId(null);
            }}
          >
            {showAdd ? "Cancel" : "Add"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[var(--sw-elevated)] border border-ink/8 px-4 py-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Cash & wallets
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular-nums text-ink tracking-tight">
              {formatCurrency(totals.cash)}
            </div>
          </div>
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40 px-4 py-3.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-rose-700/70 dark:text-rose-300/70">
              Card dues
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular-nums text-rose-700 dark:text-rose-300 tracking-tight">
              {formatCurrency(totals.due)}
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6 max-h-[72vh] overflow-y-auto">
        {showAdd && (
          <form
            onSubmit={handleCreate}
            className="space-y-3 rounded-2xl border border-sage-600/25 bg-sage-50/60 dark:bg-sage-950/25 p-4"
          >
            <p className="text-sm font-semibold text-ink">New account</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                className="sw-input"
                placeholder="Name (e.g. Groww Wallet)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
              <select className="sw-input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="bank">Bank</option>
                <option value="cash">Cash</option>
                <option value="credit">Credit card</option>
                <option value="other">Wallet / other</option>
              </select>
            </div>
            {type === "credit" ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <DaySelect
                    label="Statement / bill day"
                    value={statementDay}
                    onChange={setStatementDay}
                    required
                  />
                  <DaySelect label="Due day" value={dueDay} onChange={setDueDay} required />
                  <label className="block min-w-0">
                    <span className="sw-label">Current due</span>
                    <input
                      className="sw-input"
                      placeholder="Optional"
                      inputMode="decimal"
                      value={currentDue}
                      onChange={(e) => setCurrentDue(sanitizeAmountInput(e.target.value))}
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="sw-label">Credit limit</span>
                    <input
                      className="sw-input"
                      placeholder="Optional"
                      inputMode="decimal"
                      value={creditLimit}
                      onChange={(e) => setCreditLimit(sanitizeAmountInput(e.target.value))}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-ink-muted">{dueDayHint(statementDay, dueDay)}</p>
              </div>
            ) : (
              <input
                className="sw-input sm:max-w-xs"
                placeholder="Opening balance"
                inputMode="decimal"
                value={opening}
                onChange={(e) => setOpening(sanitizeAmountInput(e.target.value))}
              />
            )}
            <button
              type="submit"
              disabled={saving}
              className="sw-btn-primary !w-auto !min-w-[10rem]"
            >
              {saving ? "Saving…" : "Save account"}
            </button>
          </form>
        )}

        {grouped.map((group) => (
          <section key={group.key} className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-lg text-[11px] font-bold ${group.meta.mark}`}
              >
                {group.meta.letter}
              </span>
              <h3 className="text-sm font-semibold text-ink">{group.meta.label}</h3>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${group.meta.chip}`}>
                {group.accounts.length}
              </span>
            </div>
            <ul className="space-y-2">
              {group.accounts.map((account) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  expanded={expandedId === account.id}
                  onToggle={() =>
                    setExpandedId((current) => (current === account.id ? null : account.id))
                  }
                  onChanged={onChanged}
                  onSetDefault={setDefault}
                  onRemove={remove}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </ModalShell>
  );
}

export default AccountsModal;
