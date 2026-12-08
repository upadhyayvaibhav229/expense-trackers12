import { useState } from "react";
import useFetch from "../hooks/useFetch";
import { budgetApi, categoryApi } from "../services";
import { errMsg } from "../services/api";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import BudgetBar from "../components/BudgetBar";
import { EXPENSE_CATEGORIES } from "../utils/constants";
import { currentMonth } from "../utils/format";

export default function Budgets() {
  const [month, setMonth] = useState(currentMonth());
  const { data, loading, error, reload } = useFetch(() => budgetApi.get(month), [month]);
  const customCategories = useFetch(() => categoryApi.list(), []);
  const [overall, setOverall] = useState("");
  const [cat, setCat] = useState({ category: EXPENSE_CATEGORIES[0], amount: "" });
  const [formError, setFormError] = useState("");

  const b = data?.data;
  const customExpenseCategories = (customCategories.data?.data || [])
    .filter((category) => category.type === "expense")
    .map((category) => category.name)
    .filter((name) => !EXPENSE_CATEGORIES.some((defaultName) => defaultName.toLowerCase() === name.toLowerCase()));
  const categoryOptions = [...EXPENSE_CATEGORIES, ...customExpenseCategories];

  const save = async (body) => {
    setFormError("");
    if (!(Number(body.amount) > 0)) return setFormError("Enter an amount greater than 0");
    try {
      await budgetApi.upsert({ month, category: body.category ?? null, amount: Number(body.amount) });
      reload();
    } catch (e) {
      setFormError(errMsg(e));
    }
  };

  const remove = async (id) => {
    try { await budgetApi.remove(id); reload(); } catch (e) { setFormError(errMsg(e)); }
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Budgets</h1>
        <label className="field field-inline"><span>Month</span>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </label>
      </div>

      {formError && <p className="form-error" role="alert">{formError}</p>}
      {loading && <Loader label="Loading budgets" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {customCategories.error && (
        <ErrorState message={customCategories.error} onRetry={customCategories.reload} />
      )}

      {b && !loading && (
        <>
          <section className="card">
            <h2>Overall monthly budget</h2>
            {b.overall ? (
              <>
                <BudgetBar label="Overall" spent={b.overall.spent} amount={b.overall.amount} month={month} />
                <button className="link danger" onClick={() => remove(b.overall._id)}>Remove budget</button>
              </>
            ) : (
              <EmptyState icon="🎯" title="No overall budget for this month" hint="Set a number to track against." />
            )}
            <form className="form form-row" onSubmit={(e) => { e.preventDefault(); save({ amount: overall }); }}>
              <label className="field"><span>{b.overall ? "Change amount" : "Budget amount"}</span>
                <input type="number" min="0" step="0.01" value={overall} onChange={(e) => setOverall(e.target.value)} />
              </label>
              <button className="btn btn-primary">Save budget</button>
            </form>
          </section>

          <section className="card">
            <h2>Category budgets</h2>
            {b.categories.length === 0 && <EmptyState icon="🧩" title="No category budgets" hint="Cap a category like Food at a monthly amount." />}
            {b.categories.map((c) => (
              <div key={c._id} className="budget-row">
                <BudgetBar label={c.category} spent={c.spent} amount={c.amount} month={month} />
                <button className="link danger" onClick={() => remove(c._id)}>Remove</button>
              </div>
            ))}
            <form className="form form-row" onSubmit={(e) => { e.preventDefault(); save(cat); }}>
              <label className="field"><span>Category</span>
                <select value={cat.category} onChange={(e) => setCat({ ...cat, category: e.target.value })}>
                  {categoryOptions.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="field"><span>Amount</span>
                <input type="number" min="0" step="0.01" value={cat.amount} onChange={(e) => setCat({ ...cat, amount: e.target.value })} />
              </label>
              <button className="btn btn-primary">Save category budget</button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
