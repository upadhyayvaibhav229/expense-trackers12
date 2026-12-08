import { useState } from "react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, RECURRENCES } from "../utils/constants";
import { todayISO, toInputDate } from "../utils/format";

export default function TransactionForm({
  initial,
  accounts = [],
  customCategories = [],
  onSubmit,
  onCancel,
  onCreateCategory,
  submitting = false,
  serverError = "",
}) {
  const [form, setForm] = useState(() => ({
    type: initial?.type || "expense",
    amount: initial?.amount ?? "",
    category: initial?.category || "",
    account: initial?.account?._id || initial?.account || accounts[0]?._id || "",
    note: initial?.note || "",
    date: initial?.date ? toInputDate(initial.date) : todayISO(),
    isRecurring: initial?.isRecurring || false,
    recurrence: initial?.recurrence || "monthly",
  }));
  const [attachment, setAttachment] = useState(null);
  const [attachmentError, setAttachmentError] = useState("");
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [errors, setErrors] = useState({});
  const [newCat, setNewCat] = useState("");
  const [catError, setCatError] = useState("");

  const defaults = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const custom = customCategories.filter((c) => c.type === form.type).map((c) => c.name);
  const categories = [...defaults, ...custom.filter((c) => !defaults.includes(c))];

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const setType = (type) => setForm((f) => ({ ...f, type, category: "" }));

  const validate = () => {
    const e = {};
    if (!(Number(form.amount) > 0)) e.amount = "Enter an amount greater than 0";
    if (!form.category) e.category = "Choose a category";
    if (!form.account) e.account = "Choose an account";
    if (!form.date) e.date = "Pick a date";
    return e;
  };

  const submit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    onSubmit({
      type: form.type,
      amount: Number(form.amount),
      category: form.category,
      account: form.account,
      note: form.note.trim(),
      date: form.date,
      isRecurring: form.isRecurring,
      recurrence: form.isRecurring ? form.recurrence : undefined,
      attachment,
      ...(initial?._id && removeAttachment ? { removeAttachment: true } : {}),
    });
  };

  const addCategory = async () => {
    const name = newCat.trim();
    if (!name) return;
    setCatError("");
    try {
      await onCreateCategory({ name, type: form.type });
      setForm((f) => ({ ...f, category: name }));
      setNewCat("");
    } catch (err) {
      setCatError(err.message || "Could not add category");
    }
  };

  if (accounts.length === 0) {
    return (
      <div className="state">
        <p>You need an account before adding transactions.</p>
        <a className="btn btn-primary" href="/accounts">Create an account</a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="form">
      <div className="seg" role="group" aria-label="Transaction type">
        {["expense", "income"].map((t) => (
          <button type="button" key={t} className={form.type === t ? `seg-btn on ${t}` : "seg-btn"} aria-pressed={form.type === t} onClick={() => setType(t)}>
            {t === "expense" ? "Expense" : "Income"}
          </button>
        ))}
      </div>

      <label className="field">
        <span>Amount</span>
        <input type="number" inputMode="decimal" min="0" step="0.01" value={form.amount} onChange={set("amount")} aria-invalid={!!errors.amount} />
        {errors.amount && <em className="field-error">{errors.amount}</em>}
      </label>

      <label className="field">
        <span>Category</span>
        <select value={form.category} onChange={set("category")} aria-invalid={!!errors.category}>
          <option value="">Select a category</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {errors.category && <em className="field-error">{errors.category}</em>}
      </label>

      {onCreateCategory && (
        <div className="inline-add">
          <input aria-label="New custom category" placeholder="Add your own category" value={newCat} onChange={(e) => setNewCat(e.target.value)} maxLength={40} />
          <button type="button" className="btn btn-ghost" onClick={addCategory}>Add category</button>
          {catError && <em className="field-error">{catError}</em>}
        </div>
      )}

      <label className="field">
        <span>Account</span>
        <select value={form.account} onChange={set("account")} aria-invalid={!!errors.account}>
          {accounts.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
        {errors.account && <em className="field-error">{errors.account}</em>}
      </label>

      <label className="field">
        <span>Date</span>
        <input type="date" value={form.date} onChange={set("date")} aria-invalid={!!errors.date} />
        {errors.date && <em className="field-error">{errors.date}</em>}
      </label>

      <label className="field">
        <span>Note</span>
        <input type="text" maxLength={200} value={form.note} onChange={set("note")} placeholder="What was this for?" />
      </label>

      <label className="field">
        <span>Attachment (optional)</span>
        <input
          type="file"
          accept="image/png,image/jpeg,application/pdf"
          onChange={(e) => {
            const file = e.target.files?.[0] || null;
            if (file && file.size > 5 * 1024 * 1024) {
              setAttachment(null);
              setAttachmentError("Attachment must be 5 MB or smaller");
              e.target.value = "";
              return;
            }
            setAttachment(file);
            if (file) setRemoveAttachment(false);
            setAttachmentError("");
          }}
        />
        <span className="muted">PNG, JPEG, or PDF · maximum 5 MB</span>
        {initial?.attachment?.filename && !removeAttachment && (
          <span className="muted">Current file: {initial.attachment.filename} (select another file to replace it)</span>
        )}
        {initial?.attachment?.filename && (
          <button
            type="button"
            className="link danger"
            onClick={() => {
              setAttachment(null);
              setRemoveAttachment((removed) => !removed);
            }}
          >
            {removeAttachment ? "Keep current attachment" : "Remove current attachment"}
          </button>
        )}
        {removeAttachment && <span className="muted">The attachment will be removed when you save.</span>}
        {attachment?.name && <span className="muted">Selected: {attachment.name}</span>}
        {attachmentError && <em className="field-error">{attachmentError}</em>}
      </label>

      <label className="check">
        <input type="checkbox" checked={form.isRecurring} onChange={set("isRecurring")} />
        <span>Repeat this transaction</span>
      </label>
      {form.isRecurring && (
        <label className="field">
          <span>Repeats</span>
          <select value={form.recurrence} onChange={set("recurrence")}>
            {RECURRENCES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
      )}

      {serverError && <p className="form-error" role="alert">{serverError}</p>}

      <div className="form-actions">
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving…" : "Save transaction"}
        </button>
      </div>
    </form>
  );
}
