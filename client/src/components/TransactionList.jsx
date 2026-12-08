import { useState } from "react";
import { categoryIcon } from "../utils/constants";
import { money, shortDate } from "../utils/format";
import { txApi } from "../services";
import { errMsg } from "../services/api";
import EmptyState from "./EmptyState";

export default function TransactionList({ items, onEdit, onDelete, emptyHint }) {
  const [downloadError, setDownloadError] = useState("");

  if (!items || items.length === 0) {
    return <EmptyState icon="🧾" title="No transactions found" hint={emptyHint || "Add a transaction or adjust your filters."} />;
  }

  const downloadAttachment = async (transaction) => {
    setDownloadError("");
    try {
      const blob = await txApi.downloadAttachment(transaction._id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = transaction.attachment.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDownloadError(errMsg(error));
    }
  };

  return (
    <>
      {downloadError && <p className="form-error" role="alert">{downloadError}</p>}
      <ul className="tx-list">
        {items.map((t) => (
          <li key={t._id} className="tx">
            <span className="tx-icon" aria-hidden="true">{categoryIcon(t.category)}</span>
            <div className="tx-main">
              <strong>{t.category}</strong>
              <span className="muted tx-note">{t.note || "No note"}</span>
              <span className="muted tx-meta">
                {shortDate(t.date)} · {t.account?.name || "Account"}
                {t.isRecurring ? " · repeats " + t.recurrence : ""}
              </span>
              {t.attachment && (
                <button className="link" onClick={() => downloadAttachment(t)}>
                  Download {t.attachment.filename}
                </button>
              )}
            </div>
            <div className="tx-side">
              <span className={`tx-amount ${t.type}`} aria-label={`${t.type} ${t.amount}`}>
                <span className={`dot ${t.type}`} aria-hidden="true" />
                {t.type === "income" ? "+" : "-"}{money(t.amount)}
              </span>
              {(onEdit || onDelete) && (
                <span className="tx-actions">
                  {onEdit && <button className="link" onClick={() => onEdit(t)}>Edit</button>}
                  {onDelete && <button className="link danger" onClick={() => onDelete(t)}>Delete</button>}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
