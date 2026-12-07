import { budgetStatus, money } from "../utils/format";

export default function BudgetBar({ label, spent, amount, month }) {
  const { pct, level, message } = budgetStatus(spent, amount, month);
  return (
    <div className="budget">
      <div className="budget-top">
        <span>{label}</span>
        <span className="muted">{money(spent)} of {money(amount)}</span>
      </div>
      <div className="bar" role="progressbar" aria-valuenow={Math.min(pct, 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${label} budget used`}>
        <div className={`bar-fill ${level}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <div className="budget-bottom">
        <span className="muted">{pct}% used</span>
        {message && <span className={`warn ${level}`} role="status">{message}</span>}
      </div>
    </div>
  );
}
