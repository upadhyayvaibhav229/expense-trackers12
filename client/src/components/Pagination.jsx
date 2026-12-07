export default function Pagination({ page, pages, total, onChange }) {
  if (!pages || pages <= 1) return total ? <p className="muted pager-note">{total} result{total === 1 ? "" : "s"}</p> : null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button className="btn btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages} <span className="muted">({total} total)</span></span>
      <button className="btn btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}
