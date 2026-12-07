import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../utils/constants";

export const EMPTY_FILTERS = {
  search: "", type: "", category: "", account: "", from: "", to: "", minAmount: "", maxAmount: "",
};

export default function Filters({ filters, accounts = [], customCategories = [], onChange, onReset }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.value });
  const base = filters.type === "income" ? INCOME_CATEGORIES : filters.type === "expense" ? EXPENSE_CATEGORIES : [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];
  const custom = customCategories.filter((c) => !filters.type || c.type === filters.type).map((c) => c.name);
  const categories = [...new Set([...base, ...custom])];

  return (
    <section className="card filters" aria-label="Filters">
      <label className="field wide">
        <span>Search</span>
        <input type="search" placeholder="Note, category or amount" value={filters.search} onChange={set("search")} />
      </label>
      <label className="field">
        <span>Type</span>
        <select value={filters.type} onChange={set("type")}>
          <option value="">All</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      </label>
      <label className="field">
        <span>Category</span>
        <select value={filters.category} onChange={set("category")}>
          <option value="">All</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Account</span>
        <select value={filters.account} onChange={set("account")}>
          <option value="">All</option>
          {accounts.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span>From</span>
        <input type="date" value={filters.from} onChange={set("from")} />
      </label>
      <label className="field">
        <span>To</span>
        <input type="date" value={filters.to} onChange={set("to")} />
      </label>
      <label className="field">
        <span>Min amount</span>
        <input type="number" min="0" step="0.01" value={filters.minAmount} onChange={set("minAmount")} />
      </label>
      <label className="field">
        <span>Max amount</span>
        <input type="number" min="0" step="0.01" value={filters.maxAmount} onChange={set("maxAmount")} />
      </label>
      <div className="filters-actions">
        <button className="btn btn-ghost" onClick={onReset}>Clear filters</button>
      </div>
    </section>
  );
}
