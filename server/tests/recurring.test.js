jest.mock("../src/models/Transaction", () => ({
  find: jest.fn(),
  create: jest.fn(),
  updateOne: jest.fn(),
}));

const Transaction = require("../src/models/Transaction");
const { nextDate, processRecurring } = require("../src/jobs/recurring");

describe("recurring transactions", () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date("2026-03-03T00:00:00.000Z"));
    Transaction.find.mockReturnValue({ lean: jest.fn() });
    Transaction.create.mockResolvedValue({});
    Transaction.updateOne.mockResolvedValue({ matchedCount: 1 });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("catches up missed occurrences for only the requested user", async () => {
    const template = {
      _id: "template-id",
      user: "user-id",
      type: "expense",
      amount: 25,
      category: "Rent",
      account: "account-id",
      note: "Monthly rent",
      recurrence: "daily",
      nextRunDate: new Date("2026-03-01T00:00:00.000Z"),
    };
    Transaction.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([template]),
    });

    await processRecurring("user-id");

    expect(Transaction.find).toHaveBeenCalledWith(expect.objectContaining({
      isRecurring: true,
      user: "user-id",
    }));
    expect(Transaction.create).toHaveBeenCalledTimes(3);
    expect(Transaction.create).toHaveBeenNthCalledWith(1, expect.objectContaining({
      date: new Date("2026-03-01T00:00:00.000Z"),
      isRecurring: false,
      occurrenceKey: "template-id:2026-03-01T00:00:00.000Z",
    }));
    expect(Transaction.updateOne).toHaveBeenLastCalledWith(
      expect.objectContaining({ nextRunDate: new Date("2026-03-03T00:00:00.000Z") }),
      { $set: { nextRunDate: new Date("2026-03-04T00:00:00.000Z") } }
    );
  });

  it("does not create duplicate occurrences when another login already processed one", async () => {
    const template = {
      _id: "template-id",
      user: "user-id",
      date: new Date("2026-03-01T00:00:00.000Z"),
      recurrence: "daily",
      nextRunDate: new Date("2026-03-02T00:00:00.000Z"),
    };
    Transaction.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([template]),
    });
    Transaction.create
      .mockRejectedValueOnce({ code: 11000, keyPattern: { occurrenceKey: 1 } })
      .mockResolvedValue({});

    await processRecurring("user-id");

    expect(Transaction.create).toHaveBeenCalledTimes(2);
    expect(Transaction.updateOne).toHaveBeenCalledTimes(2);
  });

  it("clamps monthly recurrences to the last day of shorter months", () => {
    expect(nextDate(new Date("2026-01-31T00:00:00.000Z"), "monthly"))
      .toEqual(new Date("2026-02-28T00:00:00.000Z"));
  });

  it("returns to the original day after a shorter month", () => {
    expect(nextDate(new Date("2026-02-28T00:00:00.000Z"), "monthly", 31))
      .toEqual(new Date("2026-03-31T00:00:00.000Z"));
    expect(nextDate(new Date("2031-02-28T00:00:00.000Z"), "yearly", 29))
      .toEqual(new Date("2032-02-29T00:00:00.000Z"));
  });
});
