import { useMemo, useState } from "react";
import useFetch from "../hooks/useFetch";
import useDebounce from "../hooks/useDebounce";
import { accountApi, categoryApi, txApi } from "../services";
import { errMsg } from "../services/api";
import Filters, { EMPTY_FILTERS } from "../components/Filters";
import TransactionList from "../components/TransactionList";
import TransactionModal from "../components/TransactionModal";
import Pagination from "../components/Pagination";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";

const PAGE_SIZE = 10;

export default function Transactions() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // tx | {} (new) | null
  const [actionError, setActionError] = useState("");
  const [exporting, setExporting] = useState(false);

  const debouncedSearch = useDebounce(filters.search, 400);
  const params = useMemo(
    () => ({ ...filters, search: debouncedSearch, page, limit: PAGE_SIZE }),
    [filters, debouncedSearch, page]
  );

  const list = useFetch(() => txApi.list(params), [JSON.stringify(params)]);
  const accounts = useFetch(() => accountApi.list(), []);
  const cats = useFetch(() => categoryApi.list(), []);

  const changeFilters = (next) => { setFilters(next); setPage(1); };
  const reset = () => { setFilters(EMPTY_FILTERS); setPage(1); };

  const remove = async (t) => {
    if (!window.confirm(`Delete this ${t.category} transaction?`)) return;
    setActionError("");
    try {
      await txApi.remove(t._id);
      list.reload();
    } catch (e) {
      setActionError(errMsg(e));
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setActionError("");
    try {
      const { page: _p, limit: _l, ...active } = params; // export ignores pagination, keeps filters
      const blob = await txApi.exportCsv(active);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "transactions.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setActionError("Export failed. " + errMsg(e));
    } finally {
      setExporting(false);
    }
  };

  const pagination = list.data?.pagination;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Transactions</h1>
        <div className="row">
          <button className="btn" onClick={exportCsv} disabled={exporting}>{exporting ? "Exporting…" : "Export CSV"}</button>
          <button className="btn btn-primary" onClick={() => setEditing({})}>Add transaction</button>
        </div>
      </div>

      <Filters
        filters={filters}
        accounts={accounts.data?.data || []}
        customCategories={cats.data?.data || []}
        onChange={changeFilters}
        onReset={reset}
      />

      {actionError && <p className="form-error" role="alert">{actionError}</p>}

      <section className="card">
        {list.loading && <Loader label="Loading transactions" />}
        {list.error && <ErrorState message={list.error} onRetry={list.reload} />}
        {!list.loading && !list.error && (
          <>
            <TransactionList items={list.data?.data} onEdit={setEditing} onDelete={remove} />
            <Pagination page={pagination?.page || 1} pages={pagination?.pages || 1} total={pagination?.total || 0} onChange={setPage} />
          </>
        )}
      </section>

      {editing && (
        <TransactionModal
          initial={editing._id ? editing : undefined}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); list.reload(); }}
        />
      )}
    </div>
  );
}
