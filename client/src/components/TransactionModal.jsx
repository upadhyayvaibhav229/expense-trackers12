import { useState } from "react";
import Modal from "./Modal";
import Loader from "./Loader";
import ErrorState from "./ErrorState";
import TransactionForm from "./TransactionForm";
import useFetch from "../hooks/useFetch";
import { accountApi, categoryApi, txApi } from "../services";
import { errMsg } from "../services/api";

// Add / edit transaction in a modal. Loads accounts + custom categories itself.
export default function TransactionModal({ initial, onClose, onSaved }) {
  const accounts = useFetch(() => accountApi.list(), []);
  const cats = useFetch(() => categoryApi.list(), []);
  const [extra, setExtra] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const save = async (payload) => {
    setSubmitting(true);
    setError("");
    try {
      if (initial?._id) await txApi.update(initial._id, payload);
      else await txApi.create(payload);
      onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSubmitting(false);
    }
  };

  const createCategory = async (body) => {
    try {
      const res = await categoryApi.create(body);
      setExtra((l) => [...l, res.data]);
    } catch (e) {
      throw new Error(errMsg(e));
    }
  };

  let content;
  if (accounts.loading || cats.loading) content = <Loader label="Loading form" />;
  else if (accounts.error) content = <ErrorState message={accounts.error} onRetry={accounts.reload} />;
  else {
    content = (
      <TransactionForm
        initial={initial}
        accounts={accounts.data?.data || []}
        customCategories={[...(cats.data?.data || []), ...extra]}
        onSubmit={save}
        onCancel={onClose}
        onCreateCategory={createCategory}
        submitting={submitting}
        serverError={error}
      />
    );
  }

  return <Modal title={initial?._id ? "Edit transaction" : "Add transaction"} onClose={onClose}>{content}</Modal>;
}
