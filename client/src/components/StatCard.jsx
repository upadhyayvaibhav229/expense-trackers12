export default function StatCard({ label, value, tone }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong className={`stat-value ${tone || ""}`}>{value}</strong>
    </div>
  );
}
