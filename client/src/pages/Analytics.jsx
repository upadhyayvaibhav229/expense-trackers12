import { useState } from "react";
import useFetch from "../hooks/useFetch";
import { analyticsApi } from "../services";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";
import StatCard from "../components/StatCard";
import { CategoryPie, TrendChart } from "../components/Charts";
import { RANGES } from "../utils/constants";
import { money, todayISO } from "../utils/format";

export default function Analytics() {
  const [range, setRange] = useState("month");
  const [kind, setKind] = useState("bar");
  const { data, loading, error, reload } = useFetch(() => analyticsApi.get(range, todayISO()), [range]);
  const a = data?.data;
  const label = RANGES.find((r) => r.value === range)?.label;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Analytics</h1>
        <div className="seg" role="tablist" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r.value} role="tab" aria-selected={range === r.value} className={range === r.value ? "seg-btn on" : "seg-btn"} onClick={() => setRange(r.value)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <Loader label="Crunching your numbers" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {a && !loading && (
        <>
          <div className="grid-3">
            <StatCard label={`Income (${label})`} value={money(a.income)} tone="income" />
            <StatCard label={`Expenses (${label})`} value={money(a.expense)} tone="expense" />
            <StatCard label="Net savings" value={money(a.netSavings)} tone={a.netSavings < 0 ? "expense" : "income"} />
          </div>

          <div className="grid-2">
            <section className="card">
              <h2>Spending by category</h2>
              <CategoryPie data={a.categoryBreakdown} />
            </section>
            <section className="card">
              <div className="card-head">
                <h2>Spending trend</h2>
                <div className="seg seg-sm" role="group" aria-label="Chart type">
                  <button className={kind === "bar" ? "seg-btn on" : "seg-btn"} onClick={() => setKind("bar")}>Bar</button>
                  <button className={kind === "line" ? "seg-btn on" : "seg-btn"} onClick={() => setKind("line")}>Line</button>
                </div>
              </div>
              <TrendChart data={a.trend} kind={kind} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
