export const EXPENSE_CATEGORIES = [
  "Food", "Travel", "Shopping", "Bills", "Rent",
  "Entertainment", "Health", "Education", "Subscription", "Other",
];
export const INCOME_CATEGORIES = ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"];
export const ACCOUNT_TYPES = ["Cash", "Bank Account", "Credit Card", "Wallet", "Savings"];
export const RECURRENCES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];
export const RANGES = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "3months", label: "3 Months" },
  { value: "year", label: "Year" },
];

const ICONS = {
  Food: "🍽️", Travel: "✈️", Shopping: "🛍️", Bills: "🧾", Rent: "🏠",
  Entertainment: "🎬", Health: "💊", Education: "🎓", Subscription: "🔁",
  Salary: "💼", Freelance: "💻", Business: "🏪", Investment: "📈", Gift: "🎁",
  Other: "📦",
};
export const categoryIcon = (name) => ICONS[name] || "🏷️";

export const CHART_COLORS = [
  "#0f766e", "#e4572e", "#2f6f9f", "#c98a00", "#7a5c99",
  "#4c956c", "#b5446e", "#6b7c85", "#d9822b", "#3d5a80",
];
