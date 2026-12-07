import { useState } from "react";
import useFetch from "../hooks/useFetch";
import { accountApi } from "../services";
import { errMsg } from "../services/api";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import { ACCOUNT_TYPES } from "../utils/constants";
import { money } from "../utils/format";

const ICON = { Cash: "💵", "Bank Account": "🏦", "Credit Card": "💳", Wallet: "👛", Savings: "🐖" };

export default function Accounts() {
  const { data, loading, error, reload } = useFetch(() => accountApi.list(), []);
  const [form, setForm] = useState({ name: "", type: "Cash", openingBalance: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const accounts = data?.data || [];
  const total = accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  const add = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setFormError("Give the account a name");
    setSaving(true);
    setFormError("");
    try {
      await accountApi.create({ name: form.name.trim(), type: form.type, openingBalance: Number(form.openingBalance) || 0 });
      setForm({ name: "", type: "Cash", openingBalance: "" });
      reload();
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (a) => {
    if (!window.confirm(`Delete "${a.name}"?`)) return;
    try {
      await accountApi.remove(a._id);
      reload();
    } catch (err) {
      setFormError(errMsg(err));
    }
  };

  return (
    <div className="page">
      <div className="page-head"><h1>Accounts</h1></div>

      <section className="hero hero-sm" aria-label="Combined balance">
        <span className="hero-label">Combined balance</span>
        <strong className="hero-value">{money(total)}</strong>
      </section>

      <section className="card">
        <h2>Add an account</h2>
        <form onSubmit={add} className="form form-row" noValidate>
          <label className="field"><span>Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={40} /></label>
          <label className="field"><span>Type</span>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {ACCOUNT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="field"><span>Opening balance</span><input type="number" step="0.01" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} /></label>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Adding…" : "Add account"}</button>
        </form>
        {formError && <p className="form-error" role="alert">{formError}</p>}
      </section>

      <section className="card">
        <h2>Individual account balances</h2>
        {loading && <Loader label="Loading accounts" />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && accounts.length === 0 && (
          <EmptyState icon="🏦" title="No accounts yet" hint="Add Cash or a bank account above. Every transaction belongs to one." />
        )}
        {!loading && !error && accounts.length > 0 && (
          <ul className="acc-list">
            {accounts.map((a) => (
              <li key={a._id} className="acc">
                <span className="tx-icon" aria-hidden="true">{ICON[a.type] || "💰"}</span>
                <div className="tx-main"><strong>{a.name}</strong><span className="muted">{a.type}</span></div>
                <div className="acc-balance">
                  <span className="muted">Balance</span>
                  <strong className={a.balance < 0 ? "expense" : ""}>{money(a.balance)}</strong>
                </div>
                <button className="link danger" onClick={() => remove(a)}>Delete</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
