import { api } from "./api.ts";

export type GroupRole = "ADMIN" | "MEMBER";
export type GroupType = "FLAT" | "TRIP" | "HOME" | "OTHER";

export type ExpenseGroup = {
  id: string;
  name: string;
  description: string;
  groupType: GroupType;
  address: string | null;
  createdBy: string | null;
  status: "ACTIVE" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
  currentUserRole: GroupRole;
  memberCount: number;
};

export type GroupMember = {
  userId: string;
  phoneNumber: string;
  role: GroupRole;
  membershipStatus: "ACTIVE" | "LEFT" | "REMOVED";
  joinedAt: string;
};

export type GroupInvitation = {
  id: string;
  groupId: string;
  groupName: string;
  invitedMobile: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "CANCELLED";
  expiresAt: string;
  createdAt: string;
};

export type CreatedInvitation = {
  id: string;
  groupId: string;
  invitedMobile: string;
  expiresAt: string;
  invitationToken: string;
};

export type Balance = {
  userId: string;
  phoneNumber: string;
  balance: number;
};

export type Settlement = {
  id: string;
  paidBy: string;
  paidTo: string;
  amount: number;
  description: string;
  status: "PENDING" | "SETTLED" | "CANCELLED";
  settledAt: string | null;
  createdAt: string;
};

export type GroupReport = {
  totalSpent: number;
  expenseCount: number;
  categoryTotals: Record<string, number>;
};

export async function listGroups(): Promise<ExpenseGroup[]> {
  const { data } = await api.get<ExpenseGroup[]>("/api/groups");
  return data;
}

export async function createGroup(input: {
  name: string;
  description: string;
  groupType: GroupType;
  address?: string;
}): Promise<ExpenseGroup> {
  const { data } = await api.post<ExpenseGroup>("/api/groups", input);
  return data;
}

export async function updateGroup(
  groupId: string,
  input: { name: string; description: string; groupType: GroupType; address?: string },
): Promise<ExpenseGroup> {
  const { data } = await api.put<ExpenseGroup>(`/api/groups/${groupId}`, input);
  return data;
}

export async function archiveGroup(groupId: string): Promise<void> {
  await api.delete(`/api/groups/${groupId}`);
}

export async function listGroupMembers(groupId: string): Promise<GroupMember[]> {
  const { data } = await api.get<GroupMember[]>(`/api/groups/${groupId}/members`);
  return data;
}

export async function leaveGroup(groupId: string): Promise<void> {
  await api.delete(`/api/groups/${groupId}/members/me`);
}

export async function removeGroupMember(groupId: string, userId: string): Promise<void> {
  await api.delete(`/api/groups/${groupId}/members/${userId}`);
}

export async function setGroupMemberRole(
  groupId: string,
  userId: string,
  role: GroupRole,
): Promise<GroupMember> {
  const { data } = await api.put<GroupMember>(`/api/groups/${groupId}/members/${userId}/role`, { role });
  return data;
}

export async function createGroupInvitation(
  groupId: string,
  invitedMobile: string,
): Promise<CreatedInvitation> {
  const { data } = await api.post<CreatedInvitation>(`/api/groups/${groupId}/invitations`, {
    invitedMobile,
  });
  return data;
}

export async function acceptInvitationToken(token: string): Promise<void> {
  await api.post(`/api/invitations/accept/${encodeURIComponent(token)}`);
}

export async function listGroupInvitations(groupId: string): Promise<GroupInvitation[]> {
  const { data } = await api.get<GroupInvitation[]>(`/api/groups/${groupId}/invitations`);
  return data;
}

export async function listMyInvitations(): Promise<GroupInvitation[]> {
  const { data } = await api.get<GroupInvitation[]>("/api/invitations");
  return data;
}

export async function acceptInvitation(invitationId: string): Promise<void> {
  await api.post(`/api/invitations/${invitationId}/accept`);
}

export async function rejectInvitation(invitationId: string): Promise<void> {
  await api.post(`/api/invitations/${invitationId}/reject`);
}

export async function cancelInvitation(groupId: string, invitationId: string): Promise<void> {
  await api.delete(`/api/groups/${groupId}/invitations/${invitationId}`);
}

export async function getGroupBalances(groupId: string): Promise<Balance[]> {
  const { data } = await api.get<Balance[]>(`/api/groups/${groupId}/balances`);
  return data;
}

export async function getGroupReport(groupId: string): Promise<GroupReport> {
  const { data } = await api.get<GroupReport>(`/api/groups/${groupId}/reports/summary`);
  return data;
}

export async function listSettlements(groupId: string): Promise<Settlement[]> {
  const { data } = await api.get<Settlement[]>(`/api/groups/${groupId}/settlements`);
  return data;
}

export async function recordSettlement(
  groupId: string,
  input: { paidBy: string; paidTo: string; amount: number; description: string },
): Promise<Settlement> {
  const { data } = await api.post<Settlement>(`/api/groups/${groupId}/settlements`, input);
  return data;
}
