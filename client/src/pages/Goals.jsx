import { useState } from "react";
import useFetch from "../hooks/useFetch";
import { goalApi } from "../services";
import { errMsg } from "../services/api";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import { money, shortDate, toInputDate } from "../utils/format";

function GoalForm({ initial, onSubmit, onCancel, saving, error }) {
  const [f, setF] = useState({
    name: initial?.name || "",
    targetAmount: initial?.targetAmount ?? "",
    currentAmount: initial?.currentAmount ?? 0,
    targetDate: initial?.targetDate ? toInputDate(initial.targetDate) : "",
  });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!f.name.trim()) next.name = "Name your goal";
    if (!(Number(f.targetAmount) > 0)) next.targetAmount = "Target must be greater than 0";
    if (Number(f.currentAmount) < 0) next.currentAmount = "Can't be negative";
    if (!f.targetDate) next.targetDate = "Pick a target date";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({ name: f.name.trim(), targetAmount: Number(f.targetAmount), currentAmount: Number(f.currentAmount) || 0, targetDate: f.targetDate });
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label className="field"><span>Goal name</span><input value={f.name} onChange={set("name")} maxLength={60} />{errors.name && <em className="field-error">{errors.name}</em>}</label>
      <label className="field"><span>Target amount</span><input type="number" min="0" step="0.01" value={f.targetAmount} onChange={set("targetAmount")} />{errors.targetAmount && <em className="field-error">{errors.targetAmount}</em>}</label>
      <label className="field"><span>Saved so far</span><input type="number" min="0" step="0.01" value={f.currentAmount} onChange={set("currentAmount")} />{errors.currentAmount && <em className="field-error">{errors.currentAmount}</em>}</label>
      <label className="field"><span>Target date</span><input type="date" value={f.targetDate} onChange={set("targetDate")} />{errors.targetDate && <em className="field-error">{errors.targetDate}</em>}</label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save goal"}</button>
      </div>
    </form>
  );
}

export default function Goals() {
  const { data, loading, error, reload } = useFetch(() => goalApi.list(), []);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const goals = data?.data || [];

  const save = async (payload) => {
    setSaving(true);
    setFormError("");
    try {
      if (editing._id) await goalApi.update(editing._id, payload);
      else await goalApi.create(payload);
      setEditing(null);
      reload();
    } catch (e) {
      setFormError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (g) => {
    if (!window.confirm(`Delete "${g.name}"?`)) return;
    try { await goalApi.remove(g._id); reload(); } catch (e) { setFormError(errMsg(e)); }
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Savings goals</h1>
        <button className="btn btn-primary" onClick={() => { setFormError(""); setEditing({}); }}>New goal</button>
      </div>

      {loading && <Loader label="Loading goals" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && goals.length === 0 && (
        <EmptyState icon="⚑" title="No savings goals yet" hint="Name something you're saving for, like a new laptop." />
      )}

      <div className="grid-2">
        {goals.map((g) => {
          const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
          return (
            <article key={g._id} className="card">
              <div className="card-head">
                <h2>{g.name}</h2>
                <span className="muted">by {shortDate(g.targetDate)}</span>
              </div>
              <div className="budget-top"><span>Saved {money(g.currentAmount)}</span><span className="muted">Target {money(g.targetAmount)}</span></div>
              <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.name} progress`}>
                <div className={`bar-fill ${pct >= 100 ? "ok done" : "ok"}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="budget-bottom">
                <strong>{pct}%</strong>
                <span className="tx-actions">
                  <button className="link" onClick={() => { setFormError(""); setEditing(g); }}>Edit</button>
                  <button className="link danger" onClick={() => remove(g)}>Delete</button>
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {editing && (
        <Modal title={editing._id ? "Edit goal" : "New goal"} onClose={() => setEditing(null)}>
          <GoalForm initial={editing._id ? editing : undefined} onSubmit={save} onCancel={() => setEditing(null)} saving={saving} error={formError} />
        </Modal>
      )}
    </div>
  );
}
