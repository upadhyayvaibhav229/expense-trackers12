import { useState } from "react";
import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import { analyticsApi } from "../services";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import StatCard from "../components/StatCard";
import BudgetBar from "../components/BudgetBar";
import TransactionList from "../components/TransactionList";
import TransactionModal from "../components/TransactionModal";
import { IncomeExpenseChart } from "../components/Charts";
import { currentMonth, money, todayISO } from "../utils/format";

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(
    () => analyticsApi.summary(currentMonth(), todayISO()),
    []
  );
  const [adding, setAdding] = useState(false);

  if (loading) return <Loader label="Loading dashboard" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const s = data.data;
  const hasBudget = s.budget !== null && s.budget !== undefined && s.budget > 0;
  const spent = hasBudget ? s.budget - s.remaining : 0;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Dashboard</h1>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>Add transaction</button>
      </div>

      <section className="hero" aria-label="Current balance">
        <span className="hero-label">Current balance</span>
        <strong className="hero-value">{money(s.balance)}</strong>
        <div className="hero-split">
          <span><span className="dot income" aria-hidden="true" /> Income {money(s.totalIncome)}</span>
          <span><span className="dot expense" aria-hidden="true" /> Expenses {money(s.totalExpense)}</span>
        </div>
      </section>

      <div className="grid-3">
        <StatCard label="Monthly budget" value={hasBudget ? money(s.budget) : "Not set"} />
        <StatCard label="Remaining" value={hasBudget ? money(s.remaining) : "-"} tone={hasBudget && s.remaining < 0 ? "expense" : ""} />
        <StatCard label="Budget used" value={hasBudget ? `${s.percentUsed}%` : "-"} />
      </div>

      <section className="card">
        <h2>Monthly budget</h2>
        {hasBudget ? (
          <BudgetBar label="Overall" spent={spent} amount={s.budget} month={currentMonth()} />
        ) : (
          <EmptyState icon="🎯" title="No budget for this month" hint="Set one to see how much you have left." action={<Link className="btn" to="/budgets">Set a budget</Link>} />
        )}
      </section>

      <section className="card">
        <h2>Income vs expenses</h2>
        <IncomeExpenseChart data={s.overview} />
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Recent transactions</h2>
          <Link to="/transactions">View all</Link>
        </div>
        <TransactionList items={s.recent} emptyHint="Your latest activity shows up here." />
      </section>

      {adding && <TransactionModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
    </div>
  );
}
