import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../services/api";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email";
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
      next.password = "Use 8+ characters with at least one letter and one number";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    setError("");
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate("/accounts", { replace: true }); // first step: create an account
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-card">
        <h1>Create your account</h1>
        <p className="muted">Track income, expenses and budgets in one place.</p>
        <form onSubmit={submit} noValidate className="form">
          <label className="field">
            <span>Name</span>
            <input value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
            {errors.name && <em className="field-error">{errors.name}</em>}
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} />
            {errors.email && <em className="field-error">{errors.email}</em>}
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={form.password} onChange={set("password")} autoComplete="new-password" aria-invalid={!!errors.password} />
            {errors.password && <em className="field-error">{errors.password}</em>}
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={loading}>{loading ? "Creating…" : "Create account"}</button>
        </form>
        <p className="auth-alt">Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}
