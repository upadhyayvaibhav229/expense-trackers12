import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionList from "../components/TransactionList";
import Filters, { EMPTY_FILTERS } from "../components/Filters";

const items = [
  { _id: "1", type: "expense", amount: 25, category: "Food", note: "Lunch", date: "2026-07-01T00:00:00.000Z", account: { _id: "a", name: "Cash" } },
  { _id: "2", type: "income", amount: 2500, category: "Salary", note: "Monthly Salary", date: "2026-07-02T00:00:00.000Z", account: { _id: "b", name: "Bank" } },
];

describe("TransactionList", () => {
  it("renders category, note, account and signed amounts", () => {
    render(<TransactionList items={items} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Food")).toBeInTheDocument();
    expect(within(rows[0]).getByText(/-\$25\.00/)).toBeInTheDocument();
    expect(within(rows[1]).getByText(/\+\$2,500\.00/)).toBeInTheDocument();
    expect(within(rows[1]).getByText(/Bank/)).toBeInTheDocument();
  });

  it("shows an empty state", () => {
    render(<TransactionList items={[]} />);
    expect(screen.getByText(/no transactions found/i)).toBeInTheDocument();
  });

  it("calls edit and delete handlers", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<TransactionList items={items} onEdit={onEdit} onDelete={onDelete} />);
    await userEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await userEvent.click(screen.getAllByRole("button", { name: "Delete" })[1]);
    expect(onEdit).toHaveBeenCalledWith(items[0]);
    expect(onDelete).toHaveBeenCalledWith(items[1]);
  });
});

describe("Filters", () => {
  it("emits combined filter changes and resets", async () => {
    const onChange = vi.fn();
    const onReset = vi.fn();
    render(<Filters filters={EMPTY_FILTERS} accounts={[{ _id: "a", name: "Cash" }]} onChange={onChange} onReset={onReset} />);
    await userEvent.selectOptions(screen.getByLabelText(/^type/i), "income");
    expect(onChange).toHaveBeenLastCalledWith({ ...EMPTY_FILTERS, type: "income" });
    await userEvent.selectOptions(screen.getByLabelText(/^account/i), "a");
    expect(onChange).toHaveBeenLastCalledWith({ ...EMPTY_FILTERS, account: "a" });
    await userEvent.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(onReset).toHaveBeenCalled();
  });
});
