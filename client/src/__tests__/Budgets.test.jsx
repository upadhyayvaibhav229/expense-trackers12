import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Budgets from "../pages/Budgets";
import { budgetApi, categoryApi } from "../services";

vi.mock("../services", () => ({
  budgetApi: {
    get: vi.fn(),
    upsert: vi.fn(),
    remove: vi.fn(),
  },
  categoryApi: {
    list: vi.fn(),
  },
}));

describe("Budgets", () => {
  beforeEach(() => {
    budgetApi.get.mockResolvedValue({ data: { overall: null, categories: [] } });
    budgetApi.upsert.mockResolvedValue({});
    categoryApi.list.mockResolvedValue({
      data: [
        { name: "Pets", type: "expense" },
        { name: "Bonus", type: "income" },
      ],
    });
  });

  it("offers custom expense categories and saves a budget for one", async () => {
    render(<Budgets />);

    const category = await screen.findByLabelText(/^category/i);
    await waitFor(() => expect(screen.getByRole("option", { name: "Pets" })).toBeInTheDocument());
    fireEvent.change(category, { target: { value: "Pets" } });
    fireEvent.change(screen.getByLabelText(/^amount/i), { target: { value: "300" } });
    fireEvent.click(screen.getByRole("button", { name: /save category budget/i }));

    await waitFor(() => {
      expect(budgetApi.upsert).toHaveBeenCalledWith(expect.objectContaining({
        category: "Pets",
        amount: 300,
      }));
    });
    expect(screen.queryByRole("option", { name: "Bonus" })).not.toBeInTheDocument();
  });
});
