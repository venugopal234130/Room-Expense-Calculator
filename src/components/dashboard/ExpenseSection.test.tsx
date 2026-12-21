import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Expense } from "../../types/expense.types.ts";
import { ExpenseSection } from "./ExpenseSection.tsx";

const store: Expense[] = [];

vi.mock("../../services/expenseService.ts", () => ({
  listExpenses: vi.fn(async () => [...store]),
  createExpense: vi.fn(async (values) => {
    const item: Expense = {
      id: "exp-1",
      ...values,
      notes: values.notes ?? "",
      receipt: null,
      createdAt: new Date().toISOString(),
    };
    store.unshift(item);
    return item;
  }),
  updateExpense: vi.fn(async (id, values) => {
    const idx = store.findIndex((x) => x.id === id);
    const updated: Expense = { ...store[idx], ...values, notes: values.notes ?? "" };
    store[idx] = updated;
    return updated;
  }),
  deleteExpense: vi.fn(async (id) => {
    const idx = store.findIndex((x) => x.id === id);
    if (idx >= 0) store.splice(idx, 1);
  }),
  uploadExpenseReceipt: vi.fn(),
  fetchReceiptBlobUrl: vi.fn(),
}));

vi.mock("../../services/shareService.ts", () => ({
  listLoggedInUsers: vi.fn(async () => []),
  sendSplitShare: vi.fn(),
  listNotifications: vi.fn(async () => []),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

beforeEach(() => {
  store.length = 0;
});

describe("ExpenseSection", () => {
  it("opens the form, validates required fields, adds, edits, and deletes an expense", async () => {
    const user = userEvent.setup();
    render(<ExpenseSection defaultPaidBy="+91 98765 43210" />);

    expect(await screen.findByText("No expenses added yet")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add Expense" }));
    const dialog = screen.getByRole("dialog", { name: "Add Expense" });

    // Submit empty required fields
    await user.click(within(dialog).getByRole("button", { name: "Save Expense" }));
    expect(await within(dialog).findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/valid amount|greater than 0/i)).toBeInTheDocument();

    // Fill valid expense
    await user.selectOptions(within(dialog).getByLabelText(/Expense type/i), "Electricity");
    await user.type(within(dialog).getByLabelText(/Title/i), "BESCOM Bill");
    await user.type(within(dialog).getByLabelText(/Amount/i), "2400");
    const splitInput = within(dialog).getByLabelText(/Split among/i);
    await user.clear(splitInput);
    await user.type(splitInput, "3");
    expect(within(dialog).getByText("₹800.00")).toBeInTheDocument();

    await user.selectOptions(within(dialog).getByLabelText(/Payment mode/i), "UPI");
    await user.selectOptions(within(dialog).getByLabelText(/Status/i), "Pending");
    await user.type(within(dialog).getByLabelText(/Notes/i), "Meter 1420-1560");

    await user.click(within(dialog).getByRole("button", { name: "Save Expense" }));

    expect(await screen.findByText("BESCOM Bill")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(/₹800.00 \/ person \(3\)/)).toBeInTheDocument();
    expect(screen.getByText("Meter 1420-1560")).toBeInTheDocument();

    // Edit expense
    await user.click(screen.getByRole("button", { name: "Edit BESCOM Bill" }));
    const editDialog = screen.getByRole("dialog", { name: "Edit Expense" });
    await user.selectOptions(within(editDialog).getByLabelText(/Status/i), "Paid");
    await user.click(within(editDialog).getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText(/Updated "BESCOM Bill"/)).toBeInTheDocument();

    // Delete expense
    await user.click(screen.getByRole("button", { name: "Delete BESCOM Bill" }));
    expect(await screen.findByText("No expenses added yet")).toBeInTheDocument();
    expect(screen.queryByText("BESCOM Bill")).not.toBeInTheDocument();
  });

  it("rejects unsupported receipt file types", async () => {
    const user = userEvent.setup();
    render(<ExpenseSection defaultPaidBy="You" />);

    await user.click(screen.getByRole("button", { name: "Add Expense" }));
    const dialog = screen.getByRole("dialog", { name: "Add Expense" });
    const fileInput = within(dialog).getByLabelText(/Receipt/i);
    const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });

    // userEvent.upload ignores accept mismatches unless applyAccept is false
    const relaxedUser = userEvent.setup({ applyAccept: false });
    await relaxedUser.upload(fileInput, badFile);

    expect(await within(dialog).findByText(/JPG, PNG, WEBP image or a PDF/i)).toBeInTheDocument();
  });
});
