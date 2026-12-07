const DEFAULT_CURRENCY = "USD";
const SUPPORTED_CURRENCIES = new Set(["USD", "CAD", "GBP", "EUR", "INR", "AUD", "NZD", "JPY", "CNY", "CHF", "SGD", "AED", "ZAR"]);

// The authenticated profile keeps this preference in sync between sessions.
export const setCurrencyPreference = (currency) => {
  const safeCurrency = SUPPORTED_CURRENCIES.has(currency) ? currency : DEFAULT_CURRENCY;
  localStorage.setItem("ledgerly.currency", safeCurrency);
};

export const money = (n) => {
  const preferred = localStorage.getItem("ledgerly.currency");
  const currency = SUPPORTED_CURRENCIES.has(preferred) ? preferred : DEFAULT_CURRENCY;
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Number(n) || 0);
};

// Local-time YYYY-MM-DD (toISOString would shift the day in some timezones)
export const toInputDate = (d = new Date()) => {
  const date = new Date(d);
  const off = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - off).toISOString().slice(0, 10);
};
export const todayISO = () => toInputDate(new Date());
export const currentMonth = () => todayISO().slice(0, 7);

export const shortDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const monthLabel = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long" });
};

// Budget warnings: 50 / 75 / 90 / 100+
export function budgetStatus(spent, amount, month = currentMonth()) {
  const pct = amount > 0 ? Math.round((spent / amount) * 100) : 0;
  const name = monthLabel(month);
  if (pct >= 100) {
    return { pct, level: "over", message: `Budget exceeded by ${money(spent - amount)}.` };
  }
  if (pct >= 90) return { pct, level: "danger", message: `You have used 90% of your ${name} budget.` };
  if (pct >= 75) return { pct, level: "warn", message: `You have used 75% of your ${name} budget.` };
  if (pct >= 50) return { pct, level: "notice", message: `You have used 50% of your ${name} budget.` };
  return { pct, level: "ok", message: "" };
}
