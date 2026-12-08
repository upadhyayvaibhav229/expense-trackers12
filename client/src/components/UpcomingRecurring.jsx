import { categoryIcon } from "../utils/constants";
import { money } from "../utils/format";
import EmptyState from "./EmptyState";

function scheduledDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function UpcomingRecurring({ items = [], onAdd }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>Upcoming recurring transactions</h2>
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon="🔁"
          title="No upcoming recurring transactions"
          hint="Set a transaction to repeat to see its next scheduled date here."
          action={<button className="btn" onClick={onAdd}>Add recurring transaction</button>}
        />
      ) : (
        <ul className="tx-list">
          {items.map((item) => (
            <li key={item._id} className="tx">
              <span className="tx-icon" aria-hidden="true">{categoryIcon(item.category)}</span>
              <div className="tx-main">
                <strong>{item.category}</strong>
                <span className="muted tx-note">{item.note || "No note"}</span>
                <span className="muted tx-meta">
                  Repeats {item.recurrence} · {item.account?.name || "Account"}
                </span>
              </div>
              <div className="tx-side">
                <span className={`tx-amount ${item.type}`}>
                  <span className={`dot ${item.type}`} aria-hidden="true" />
                  {item.type === "income" ? "+" : "-"}{money(item.amount)}
                </span>
                <span className="muted">Next: {scheduledDate(item.nextRunDate)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
