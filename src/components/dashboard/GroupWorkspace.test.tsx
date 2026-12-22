import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GroupWorkspace } from "./GroupWorkspace.tsx";

const mocks = vi.hoisted(() => ({
  listGroups: vi.fn(),
  listMyInvitations: vi.fn(),
  listGroupMembers: vi.fn(),
  getGroupBalances: vi.fn(),
  getGroupReport: vi.fn(),
  listSettlements: vi.fn(),
  createGroupInvitation: vi.fn(),
  acceptInvitationToken: vi.fn(),
  listGroupInvitations: vi.fn(),
}));

vi.mock("../../services/groupService.ts", () => ({
  ...mocks,
  acceptInvitation: vi.fn(),
  acceptInvitationToken: mocks.acceptInvitationToken,
  archiveGroup: vi.fn(),
  cancelInvitation: vi.fn(),
  createGroup: vi.fn(),
  createGroupInvitation: mocks.createGroupInvitation,
  getGroupBalances: mocks.getGroupBalances,
  getGroupReport: mocks.getGroupReport,
  leaveGroup: vi.fn(),
  listGroupInvitations: mocks.listGroupInvitations,
  listGroupMembers: mocks.listGroupMembers,
  listGroups: mocks.listGroups,
  listMyInvitations: mocks.listMyInvitations,
  listSettlements: mocks.listSettlements,
  recordSettlement: vi.fn(),
  rejectInvitation: vi.fn(),
  removeGroupMember: vi.fn(),
  setGroupMemberRole: vi.fn(),
}));

vi.mock("./ExpenseSection.tsx", () => ({
  ExpenseSection: ({ groupId }: { groupId: string }) => (
    <div data-testid="selected-expense-group">{groupId}</div>
  ),
}));

const groups = [
  {
    id: "group-one",
    name: "First flat",
    description: "",
    groupType: "FLAT",
    address: null,
    createdBy: "user-1",
    status: "ACTIVE",
    createdAt: "",
    updatedAt: "",
    currentUserRole: "MEMBER",
    memberCount: 1,
  },
  {
    id: "group-two",
    name: "Trip",
    description: "",
    groupType: "TRIP",
    address: null,
    createdBy: "user-1",
    status: "ACTIVE",
    createdAt: "",
    updatedAt: "",
    currentUserRole: "MEMBER",
    memberCount: 1,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listGroups.mockResolvedValue(groups);
  mocks.listMyInvitations.mockResolvedValue([]);
  mocks.listGroupMembers.mockResolvedValue([]);
  mocks.getGroupBalances.mockResolvedValue([]);
  mocks.getGroupReport.mockResolvedValue({ totalSpent: 0, expenseCount: 0, categoryTotals: {} });
  mocks.listSettlements.mockResolvedValue([]);
  mocks.listGroupInvitations.mockResolvedValue([]);
  mocks.createGroupInvitation.mockResolvedValue({
    id: "invitation-1",
    groupId: "group-one",
    invitedMobile: "+918897592292",
    expiresAt: "2030-01-01T00:00:00Z",
    invitationToken: "test-invitation-token",
  });
  mocks.acceptInvitationToken.mockResolvedValue(undefined);
});

describe("GroupWorkspace", () => {
  it("loads a group's expenses only after that group is selected", async () => {
    render(
      <GroupWorkspace
        defaultPaidBy="+919876543210"
        currentUserId="user-1"
        currentPhone="+919876543210"
        isSystemAdmin={false}
      />,
    );

    expect(await screen.findByTestId("selected-expense-group")).toHaveTextContent("group-one");
    const selector = screen.getByRole("combobox", { name: "Select group" });
    fireEvent.change(selector, { target: { value: "group-two" } });

    await waitFor(() => {
      expect(screen.getByTestId("selected-expense-group")).toHaveTextContent("group-two");
    });
    expect(mocks.listGroupMembers).toHaveBeenCalledWith("group-two");
  });

  it("normalizes a 10-digit Indian number and creates a WhatsApp invitation link", async () => {
    const user = userEvent.setup();
    mocks.listGroups.mockResolvedValue([{ ...groups[0], currentUserRole: "ADMIN" }]);
    render(
      <GroupWorkspace
        defaultPaidBy="+919876543210"
        currentUserId="user-1"
        currentPhone="+919876543210"
        isSystemAdmin={false}
      />,
    );

    await user.type(await screen.findByRole("textbox", { name: "Mobile number to invite" }), "8897592292");
    await user.click(screen.getByRole("button", { name: "Invite" }));

    await waitFor(() => {
      expect(mocks.createGroupInvitation).toHaveBeenCalledWith("group-one", "+918897592292");
    });
    const whatsappLink = screen.getByRole("link", { name: "Share invite on WhatsApp" });
    const whatsappUrl = new URL(whatsappLink.getAttribute("href") ?? "");
    expect(whatsappUrl.origin + whatsappUrl.pathname).toBe("https://wa.me/918897592292");
    expect(whatsappUrl.searchParams.get("text")).toContain(
      "https://room-expense-calculator.onrender.com/login?invite=test-invitation-token",
    );
    expect(screen.getByRole("button", { name: "Copy invitation link" })).toBeInTheDocument();
  });

  it("accepts a WhatsApp invitation after the recipient signs in", async () => {
    const onInvitationHandled = vi.fn();
    render(
      <GroupWorkspace
        defaultPaidBy="+919876543210"
        currentUserId="user-2"
        currentPhone="+918897592292"
        isSystemAdmin={false}
        invitationToken="test-invitation-token"
        onInvitationHandled={onInvitationHandled}
      />,
    );

    await waitFor(() => {
      expect(mocks.acceptInvitationToken).toHaveBeenCalledWith("test-invitation-token");
      expect(onInvitationHandled).toHaveBeenCalledOnce();
    });
    expect(mocks.listGroups).toHaveBeenCalledTimes(2);
    expect(await screen.findByText("Invitation accepted. You have joined the group.")).toBeInTheDocument();
  });
});
