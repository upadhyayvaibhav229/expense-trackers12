import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import LoginForm from "../components/LoginForm";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../services/api";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  const submit = async (creds) => {
    setLoading(true);
    setError("");
    try {
      await login(creds);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-card">
        <h1>Welcome back</h1>
        <p className="muted">Log in to see where your money went this month.</p>
        <LoginForm onSubmit={submit} loading={loading} error={error} />
        <p className="auth-alt">New here? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}
