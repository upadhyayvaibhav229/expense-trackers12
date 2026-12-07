export default function Loader({ label = "Loading", full = false }) {
  return (
    <div className={full ? "loader loader-full" : "loader"} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}
