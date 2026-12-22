import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext.tsx";
import { ApiError } from "../services/api.ts";
import { getAccessToken, setAccessToken } from "../services/tokenStore.ts";
import { makeJwt } from "../test/jwtFixture.ts";
import { AppRoutes } from "./AppRoutes.tsx";

const { requestOtp, verifyOtp, getProfile } = vi.hoisted(() => ({
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  getProfile: vi.fn(),
}));

const groupMocks = vi.hoisted(() => ({
  acceptInvitationToken: vi.fn(),
  listGroups: vi.fn(),
  listMyInvitations: vi.fn(),
  listGroupMembers: vi.fn(),
  getGroupBalances: vi.fn(),
  getGroupReport: vi.fn(),
  listSettlements: vi.fn(),
}));

vi.mock("../services/authService.ts", () => ({
  requestOtp,
  verifyOtp,
}));

vi.mock("../services/profileService.ts", () => ({
  getProfile,
}));

vi.mock("../services/expenseService.ts", () => ({
  listExpenses: vi.fn(async () => []),
}));

vi.mock("../services/shareService.ts", () => ({
  listLoggedInUsers: vi.fn(async () => []),
  sendSplitShare: vi.fn(),
  listNotifications: vi.fn(async () => []),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

vi.mock("../services/groupService.ts", () => ({
  acceptInvitationToken: groupMocks.acceptInvitationToken,
  acceptInvitation: vi.fn(),
  archiveGroup: vi.fn(),
  cancelInvitation: vi.fn(),
  createGroup: vi.fn(),
  createGroupInvitation: vi.fn(),
  getGroupBalances: groupMocks.getGroupBalances,
  getGroupReport: groupMocks.getGroupReport,
  leaveGroup: vi.fn(),
  listGroupInvitations: vi.fn(async () => []),
  listGroupMembers: groupMocks.listGroupMembers,
  listGroups: groupMocks.listGroups,
  listMyInvitations: groupMocks.listMyInvitations,
  listSettlements: groupMocks.listSettlements,
  recordSettlement: vi.fn(),
  rejectInvitation: vi.fn(),
  removeGroupMember: vi.fn(),
  setGroupMemberRole: vi.fn(),
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("authentication flow", () => {
  beforeEach(() => {
    requestOtp.mockReset();
    verifyOtp.mockReset();
    getProfile.mockReset();
    setAccessToken(null);
    requestOtp.mockResolvedValue({ message: "OTP sent if the number is eligible" });
    verifyOtp.mockResolvedValue({
      accessToken: makeJwt({
        sub: "+919876543210",
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
      tokenType: "Bearer",
    });
    getProfile.mockResolvedValue({
      phoneNumber: "+919876543210",
      message: "User authenticated successfully",
    });
    groupMocks.acceptInvitationToken.mockResolvedValue(undefined);
    groupMocks.listGroups.mockResolvedValue([]);
    groupMocks.listMyInvitations.mockResolvedValue([]);
    groupMocks.listGroupMembers.mockResolvedValue([]);
    groupMocks.getGroupBalances.mockResolvedValue([]);
    groupMocks.getGroupReport.mockResolvedValue({
      totalSpent: 0,
      expenseCount: 0,
      categoryTotals: {},
    });
    groupMocks.listSettlements.mockResolvedValue([]);
  });

  it("blocks the dashboard until a session exists", async () => {
    renderAt("/dashboard");
    expect(await screen.findByRole("heading", { name: "Welcome Back!" })).toBeInTheDocument();
    expect(getProfile).not.toHaveBeenCalled();
  });

  it("sends a code, verifies it, loads the profile, and logs out", async () => {
    const user = userEvent.setup();
    renderAt("/login");

    await user.type(screen.getByLabelText("Mobile number"), "9876543210");
    await user.click(screen.getByRole("button", { name: "Send OTP" }));

    expect(requestOtp).toHaveBeenCalledWith("+919876543210");
    expect(await screen.findByText("+91 98765 43210")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Digit 1 of 6"));
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: "Verify OTP" }));

    expect(verifyOtp).toHaveBeenCalledWith("+919876543210", "123456");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(await screen.findByText("User authenticated successfully")).toBeInTheDocument();
    expect(screen.getByText("Authenticated")).toBeInTheDocument();
    expect(getAccessToken()).toEqual(expect.any(String));

    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByText("You have been signed out.")).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
    expect(screen.getByRole("heading", { name: "Welcome Back!" })).toBeInTheDocument();
  });

  it("preserves an invitation link through login and accepts it after OTP verification", async () => {
    const user = userEvent.setup();
    renderAt("/login?invite=invite-token");

    await user.type(screen.getByLabelText("Mobile number"), "8897592292");
    await user.click(screen.getByRole("button", { name: "Send OTP" }));
    expect(await screen.findByRole("heading", { name: "Enter the code" })).toBeInTheDocument();

    await user.click(screen.getByLabelText("Digit 1 of 6"));
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: "Verify OTP" }));

    await waitFor(() => {
      expect(groupMocks.acceptInvitationToken).toHaveBeenCalledWith("invite-token");
    });
    expect(await screen.findByText("Invitation accepted. You have joined the group.")).toBeInTheDocument();
  });

  it("shows a backend failure on the phone form and an invalid code on verify", async () => {
    const user = userEvent.setup();
    requestOtp.mockRejectedValueOnce(
      new ApiError(
        "We could not reach the authentication service. Confirm it is running and try again.",
        "network",
      ),
    );
    renderAt("/login");
    await user.type(screen.getByLabelText("Mobile number"), "9876543210");
    await user.click(screen.getByRole("button", { name: "Send OTP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach/i);

    requestOtp.mockResolvedValueOnce({ message: "OTP sent if the number is eligible" });
    await user.click(screen.getByRole("button", { name: "Send OTP" }));
    expect(await screen.findByRole("heading", { name: "Enter the code" })).toBeInTheDocument();

    verifyOtp.mockRejectedValueOnce(
      new ApiError(
        "That code is invalid or has expired. Request a new code and try again.",
        "invalid_otp",
        500,
      ),
    );
    await user.click(screen.getByLabelText("Digit 1 of 6"));
    await user.paste("000000");
    await user.click(screen.getByRole("button", { name: "Verify OTP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/invalid or has expired/i);
    expect(screen.getByRole("button", { name: "Verify OTP" })).toBeEnabled();
  });

  it("keeps an authenticated person on the dashboard and loads their profile", async () => {
    setAccessToken(
      makeJwt({
        sub: "+919876543210",
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    );
    renderAt("/login");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(await screen.findByText("User authenticated successfully")).toBeInTheDocument();
  });

  it("sends an expired session back to sign in", async () => {
    setAccessToken(
      makeJwt({
        sub: "+919876543210",
        exp: Math.floor(Date.now() / 1000) - 30,
      }),
    );
    renderAt("/dashboard");
    expect(await screen.findByText(/session has expired/i)).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it("shows a profile failure without dropping a valid session", async () => {
    setAccessToken(
      makeJwt({
        sub: "+919876543210",
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    );
    getProfile.mockRejectedValue(
      new ApiError("The authentication service is temporarily unavailable. Please try again shortly.", "server", 503),
    );
    renderAt("/dashboard");
    expect(await screen.findByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(getAccessToken()).toEqual(expect.any(String));
  });

  it("rejects an incomplete Indian number before calling the API", async () => {
    const user = userEvent.setup();
    renderAt("/login");
    await user.type(screen.getByLabelText("Mobile number"), "12345");
    await user.click(screen.getByRole("button", { name: "Send OTP" }));
    expect(await screen.findByText(/valid India number/i)).toBeInTheDocument();
    expect(requestOtp).not.toHaveBeenCalled();
  });
});
