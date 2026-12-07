import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../services/api";

const CURRENCIES = [
  ["USD", "US Dollar"],
  ["CAD", "Canadian Dollar"],
  ["GBP", "British Pound"],
  ["EUR", "Euro"],
  ["INR", "Indian Rupee"],
  ["AUD", "Australian Dollar"],
  ["NZD", "New Zealand Dollar"],
  ["JPY", "Japanese Yen"],
  ["CNY", "Chinese Yuan"],
  ["CHF", "Swiss Franc"],
  ["SGD", "Singapore Dollar"],
  ["AED", "UAE Dirham"],
  ["ZAR", "South African Rand"],
];

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user.name || "",
    country: user.country || "",
    currency: user.currency || "USD",
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setSaved(false);
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await updateProfile({
        name: form.name.trim(),
        country: form.country.trim(),
        currency: form.currency,
      });
      setSaved(true);
    } catch (requestError) {
      setError(errMsg(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Manage your profile and regional preferences.</p>
        </div>
      </div>

      <section className="card settings-card">
        <h2>Profile and preferences</h2>
        <form className="form" onSubmit={submit}>
          <label className="field">
            <span>Name</span>
            <input
              value={form.name}
              onChange={set("name")}
              autoComplete="name"
              maxLength={60}
              required
            />
          </label>

          <label className="field">
            <span>Email</span>
            <input value={user.email || ""} type="email" autoComplete="email" disabled />
          </label>

          <label className="field">
            <span>Country</span>
            <input
              value={form.country}
              onChange={set("country")}
              autoComplete="country-name"
              maxLength={80}
              placeholder="Enter your country"
              required
            />
          </label>

          <label className="field">
            <span>Currency</span>
            <select value={form.currency} onChange={set("currency")}>
              {CURRENCIES.map(([code, name]) => (
                <option key={code} value={code}>{name} ({code})</option>
              ))}
            </select>
          </label>

          <p className="muted settings-note">
            Currency changes affect how amounts are displayed; they do not convert existing values.
          </p>

          {error && <p className="form-error" role="alert">{error}</p>}
          {saved && <p className="settings-success" role="status">Your settings have been saved.</p>}

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
