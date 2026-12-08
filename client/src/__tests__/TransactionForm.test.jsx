import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionForm from "../components/TransactionForm";
import { todayISO } from "../utils/format";

const accounts = [{ _id: "a1", name: "Cash" }, { _id: "a2", name: "Bank" }];

describe("TransactionForm", () => {
  it("defaults the date to today", () => {
    render(<TransactionForm accounts={accounts} onSubmit={() => {}} />);
    expect(screen.getByLabelText(/^date/i)).toHaveValue(todayISO());
  });

  it("validates required fields", async () => {
    const onSubmit = vi.fn();
    render(<TransactionForm accounts={accounts} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: /save transaction/i }));
    expect(screen.getByText(/amount greater than 0/i)).toBeInTheDocument();
    expect(screen.getByText(/choose a category/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits a valid expense with a custom category", async () => {
    const onSubmit = vi.fn();
    render(
      <TransactionForm
        accounts={accounts}
        customCategories={[{ _id: "c1", name: "Pets", type: "expense" }]}
        onSubmit={onSubmit}
      />
    );
    await userEvent.type(screen.getByLabelText(/amount/i), "25.5");
    await userEvent.selectOptions(screen.getByLabelText(/^category/i), "Pets");
    await userEvent.type(screen.getByLabelText(/note/i), "Dog food");
    await userEvent.click(screen.getByRole("button", { name: /save transaction/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      type: "expense", amount: 25.5, category: "Pets", account: "a1", note: "Dog food", isRecurring: false,
    });
  });

  it("switches categories when the type changes and shows recurrence options", async () => {
    render(<TransactionForm accounts={accounts} onSubmit={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Income" }));
    expect(screen.getByRole("option", { name: "Salary" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Rent" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/repeat this transaction/i));
    expect(screen.getByLabelText(/^repeats/i)).toBeInTheDocument();
  });

  it("includes a selected attachment when submitting", async () => {
    const onSubmit = vi.fn();
    const file = new File(["receipt"], "receipt.png", { type: "image/png" });
    render(<TransactionForm accounts={accounts} onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/amount/i), "12");
    await userEvent.selectOptions(screen.getByLabelText(/^category/i), "Food");
    await userEvent.upload(screen.getByLabelText(/attachment/i), file);
    await userEvent.click(screen.getByRole("button", { name: /save transaction/i }));

    expect(onSubmit.mock.calls[0][0].attachment).toBe(file);
  });

  it("rejects attachments larger than 5 MB", async () => {
    const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.png", { type: "image/png" });
    render(<TransactionForm accounts={accounts} onSubmit={() => {}} />);

    await userEvent.upload(screen.getByLabelText(/attachment/i), file);

    expect(screen.getByText(/attachment must be 5 MB or smaller/i)).toBeInTheDocument();
  });

  it("submits a request to remove an existing attachment", async () => {
    const onSubmit = vi.fn();
    render(
      <TransactionForm
        initial={{
          _id: "tx1",
          type: "expense",
          amount: 12,
          category: "Food",
          account: "a1",
          date: "2026-07-01T00:00:00.000Z",
          attachment: { filename: "receipt.pdf" },
        }}
        accounts={accounts}
        onSubmit={onSubmit}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /remove current attachment/i }));
    await userEvent.click(screen.getByRole("button", { name: /save transaction/i }));

    expect(onSubmit.mock.calls[0][0].removeAttachment).toBe(true);
    expect(onSubmit.mock.calls[0][0].attachment).toBeNull();
  });
});
