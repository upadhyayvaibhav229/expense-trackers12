import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="auth">
      <div className="auth-card">
        <h1>Page not found</h1>
        <p className="muted">That address doesn't lead anywhere.</p>
        <Link className="btn btn-primary" to="/">Back to dashboard</Link>
      </div>
    </div>
  );
}
