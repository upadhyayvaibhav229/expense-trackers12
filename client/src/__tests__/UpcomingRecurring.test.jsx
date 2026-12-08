import { fireEvent, render, screen } from "@testing-library/react";
import UpcomingRecurring from "../components/UpcomingRecurring";

describe("UpcomingRecurring", () => {
  it("shows each transaction's next date, frequency, account, and amount", () => {
    const nextRunDate = "2026-12-09T00:00:00.000Z";
    const expectedDate = new Date(nextRunDate).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    render(
      <UpcomingRecurring
        items={[{
          _id: "rent-1",
          type: "expense",
          amount: 1200,
          category: "Rent",
          note: "Apartment",
          recurrence: "monthly",
          nextRunDate,
          account: { name: "Bank" },
        }]}
        onAdd={() => {}}
      />
    );

    expect(screen.getByText("Rent")).toBeInTheDocument();
    expect(screen.getByText("Repeats monthly · Bank")).toBeInTheDocument();
    expect(screen.getByText(`Next: ${expectedDate}`)).toBeInTheDocument();
    expect(screen.getByText(/-\$1,200\.00/)).toBeInTheDocument();
  });

  it("offers an add action when there are no recurring transactions", () => {
    const onAdd = vi.fn();
    render(<UpcomingRecurring onAdd={onAdd} />);

    fireEvent.click(screen.getByRole("button", { name: /add recurring transaction/i }));

    expect(onAdd).toHaveBeenCalledOnce();
  });
});
