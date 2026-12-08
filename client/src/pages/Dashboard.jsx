import { useState } from "react";
import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import { accountApi, analyticsApi, goalApi } from "../services";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import StatCard from "../components/StatCard";
import BudgetBar from "../components/BudgetBar";
import TransactionList from "../components/TransactionList";
import TransactionModal from "../components/TransactionModal";
import UpcomingRecurring from "../components/UpcomingRecurring";
import { IncomeExpenseChart } from "../components/Charts";
import { currentMonth, money, todayISO } from "../utils/format";

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(
    () => analyticsApi.summary(currentMonth(), todayISO()),
    []
  );
  const accountState = useFetch(() => accountApi.list(), []);
  const goalState = useFetch(() => goalApi.list(), []);
  const [adding, setAdding] = useState(false);

  if (loading) return <Loader label="Loading dashboard" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const s = data.data;
  const accounts = accountState.data?.data || [];
  const goals = goalState.data?.data || [];
  const goalsSaved = goals.reduce((sum, goal) => sum + (Number(goal.currentAmount) || 0), 0);
  const goalsTarget = goals.reduce((sum, goal) => sum + (Number(goal.targetAmount) || 0), 0);
  const goalsProgress = goalsTarget > 0 ? Math.min(100, Math.round((goalsSaved / goalsTarget) * 100)) : 0;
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

      <section className="card">
        <div className="card-head">
          <h2>Account balances</h2>
          <Link to="/accounts">Manage accounts</Link>
        </div>
        {accountState.loading && <Loader label="Loading account balances" />}
        {accountState.error && <ErrorState message={accountState.error} onRetry={accountState.reload} />}
        {!accountState.loading && !accountState.error && accounts.length === 0 && (
          <EmptyState
            icon="🏦"
            title="No accounts yet"
            hint="Add an account to see its balance here."
            action={<Link className="btn" to="/accounts">Add account</Link>}
          />
        )}
        {!accountState.loading && !accountState.error && accounts.length > 0 && (
          <ul className="acc-list">
            {accounts.map((account) => (
              <li key={account._id} className="acc">
                <div className="tx-main">
                  <strong>{account.name}</strong>
                  <span className="muted">{account.type}</span>
                </div>
                <strong className={account.balance < 0 ? "expense" : ""}>{money(account.balance)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid-3">
        <StatCard label="Monthly budget" value={hasBudget ? money(s.budget) : "Not set"} />
        <StatCard label="Remaining" value={hasBudget ? money(s.remaining) : "-"} tone={hasBudget && s.remaining < 0 ? "expense" : ""} />
        <StatCard label="Budget used" value={hasBudget ? `${s.percentUsed}%` : "-"} />
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Savings goals</h2>
          <Link to="/goals">View goals</Link>
        </div>
        {goalState.loading && <Loader label="Loading savings goals" />}
        {goalState.error && <ErrorState message={goalState.error} onRetry={goalState.reload} />}
        {!goalState.loading && !goalState.error && goals.length === 0 && (
          <EmptyState
            icon="⚑"
            title="No savings goals yet"
            hint="Create a goal to track your progress."
            action={<Link className="btn" to="/goals">Create a goal</Link>}
          />
        )}
        {!goalState.loading && !goalState.error && goals.length > 0 && (
          <>
            <div className="budget-top">
              <strong>{money(goalsSaved)} saved</strong>
              <span className="muted">of {money(goalsTarget)} total target</span>
            </div>
            <div
              className="bar"
              role="progressbar"
              aria-valuenow={goalsProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Overall savings goal progress"
            >
              <div className="bar-fill ok" style={{ width: `${goalsProgress}%` }} />
            </div>
            <p className="muted">{goals.length} goals · {goalsProgress}% of total target</p>
          </>
        )}
      </section>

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

      <UpcomingRecurring items={s.upcomingRecurring} onAdd={() => setAdding(true)} />

      <section className="card">
        <div className="card-head">
          <h2>Recent transactions</h2>
          <Link to="/transactions">View all</Link>
        </div>
        <TransactionList items={s.recent} emptyHint="Your latest activity shows up here." />
      </section>

      {adding && (
        <TransactionModal
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            reload();
            accountState.reload();
          }}
        />
      )}
    </div>
  );
}
