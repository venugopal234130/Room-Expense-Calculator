import { Clipboard, MessageCircle } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ApiError } from "../../services/api.ts";
import {
  acceptInvitationToken,
  acceptInvitation,
  archiveGroup,
  cancelInvitation,
  createGroup,
  createGroupInvitation,
  getGroupBalances,
  getGroupReport,
  leaveGroup,
  listGroupInvitations,
  listGroupMembers,
  listGroups,
  listMyInvitations,
  listSettlements,
  recordSettlement,
  rejectInvitation,
  removeGroupMember,
  setGroupMemberRole,
  type Balance,
  type CreatedInvitation,
  type ExpenseGroup,
  type GroupInvitation,
  type GroupMember,
  type GroupReport,
  type GroupRole,
  type GroupType,
  type Settlement,
} from "../../services/groupService.ts";
import { formatCurrency } from "../../types/expense.types.ts";
import { normalizeInvitationPhone } from "../../utils/phoneValidation.ts";
import { Alert } from "../common/Alert.tsx";
import { Button } from "../common/Button.tsx";
import { ExpenseSection } from "./ExpenseSection.tsx";

type GroupWorkspaceProps = {
  defaultPaidBy: string;
  currentUserId?: string;
  currentPhone: string;
  isSystemAdmin: boolean;
  invitationToken?: string;
  onInvitationHandled?: () => void;
};

const GROUP_TYPES: { value: GroupType; label: string }[] = [
  { value: "FLAT", label: "Flat / shared home" },
  { value: "TRIP", label: "Trip" },
  { value: "HOME", label: "Household" },
  { value: "OTHER", label: "Other" },
];

const LEGACY_GROUP_ID = "00000000-0000-0000-0000-000000000001";
const PRODUCTION_APP_URL = "https://room-expense-calculator.onrender.com";
const AdminPanel = lazy(() =>
  import("./AdminPanel.tsx").then((module) => ({ default: module.AdminPanel })),
);

export function GroupWorkspace({
  defaultPaidBy,
  currentUserId,
  currentPhone,
  isSystemAdmin,
  invitationToken,
  onInvitationHandled,
}: GroupWorkspaceProps) {
  const [groups, setGroups] = useState<ExpenseGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [myInvitations, setMyInvitations] = useState<GroupInvitation[]>([]);
  const [groupInvitations, setGroupInvitations] = useState<GroupInvitation[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [report, setReport] = useState<GroupReport | null>(null);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [createdInvitation, setCreatedInvitation] = useState<CreatedInvitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [groupFormOpen, setGroupFormOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupType, setGroupType] = useState<GroupType>("FLAT");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupAddress, setGroupAddress] = useState("");
  const [invitePhone, setInvitePhone] = useState("");
  const processedInvitationToken = useRef<string | null>(null);

  const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? null;
  const isGroupAdmin = selectedGroup?.currentUserRole === "ADMIN";
  const isArchived = selectedGroup?.status === "ARCHIVED";
  const currentBalance = balances.find((balance) => balance.userId === currentUserId)?.balance ?? 0;
  const canShowSystemAdmin = Boolean(
    isSystemAdmin && selectedGroup?.id === LEGACY_GROUP_ID && isGroupAdmin && !isArchived,
  );

  const refreshGroups = useCallback(async (selectId?: string) => {
    const [nextGroups, invitations] = await Promise.all([listGroups(), listMyInvitations()]);
    setGroups(nextGroups);
    setMyInvitations(invitations);
    setSelectedGroupId((current) => {
      if (selectId && nextGroups.some((group) => group.id === selectId)) return selectId;
      if (current && nextGroups.some((group) => group.id === current)) return current;
      return nextGroups[0]?.id ?? "";
    });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([listGroups(), listMyInvitations()])
      .then(([nextGroups, invitations]) => {
        if (!active) return;
        setGroups(nextGroups);
        setMyInvitations(invitations);
        setSelectedGroupId((current) =>
          current && nextGroups.some((group) => group.id === current)
            ? current
            : nextGroups[0]?.id ?? "",
        );
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load your groups.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedGroupId) {
      setMembers([]);
      setGroupInvitations([]);
      setBalances([]);
      setReport(null);
      setSettlements([]);
      return;
    }
    let active = true;
    setDetailsLoading(true);
    setMembers([]);
    setGroupInvitations([]);
    setBalances([]);
    setReport(null);
    setSettlements([]);
    const requests: Promise<unknown>[] = [
      listGroupMembers(selectedGroupId).then((value) => {
        if (active) setMembers(value);
      }),
      getGroupBalances(selectedGroupId).then((value) => {
        if (active) setBalances(value);
      }),
      getGroupReport(selectedGroupId).then((value) => {
        if (active) setReport(value);
      }),
      listSettlements(selectedGroupId).then((value) => {
        if (active) setSettlements(value);
      }),
    ];
    if (isGroupAdmin) {
      requests.push(listGroupInvitations(selectedGroupId).then((value) => {
        if (active) setGroupInvitations(value);
      }));
    }
    Promise.all(requests)
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load group details.");
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedGroupId, isGroupAdmin]);

  useEffect(() => {
    if (!invitationToken || processedInvitationToken.current === invitationToken) return;
    processedInvitationToken.current = invitationToken;
    setWorking(true);
    setError(null);
    acceptInvitationToken(invitationToken)
      .then(async () => {
        await refreshGroups();
        setFeedback("Invitation accepted. You have joined the group.");
      })
      .catch((reason: unknown) => {
        setError(
          reason instanceof ApiError && reason.status === 403
            ? "This invitation is for a different phone number. Sign in with the invited number to join."
            : reason instanceof Error
              ? reason.message
              : "Could not accept the group invitation.",
        );
      })
      .finally(() => {
        setWorking(false);
        onInvitationHandled?.();
      });
  }, [invitationToken, onInvitationHandled, refreshGroups]);

  const otherPositiveBalances = useMemo(
    () => balances.filter((balance) => balance.userId !== currentUserId && balance.balance > 0),
    [balances, currentUserId],
  );

  async function handleCreateGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    setError(null);
    try {
      const created = await createGroup({
        name: groupName.trim(),
        description: groupDescription.trim(),
        groupType,
        address: groupAddress.trim() || undefined,
      });
      await refreshGroups(created.id);
      setGroupFormOpen(false);
      setGroupName("");
      setGroupDescription("");
      setGroupAddress("");
      setFeedback(`Created "${created.name}".`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not create the group.");
    } finally {
      setWorking(false);
    }
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedGroup) return;
    const invitedMobile = normalizeInvitationPhone(invitePhone);
    if (!invitedMobile) {
      setError("Enter a valid 10-digit Indian mobile number or an international number with country code.");
      return;
    }
    setWorking(true);
    setError(null);
    setCreatedInvitation(null);
    try {
      const invitation = await createGroupInvitation(selectedGroup.id, invitedMobile);
      setCreatedInvitation(invitation);
      setInvitePhone("");
      const pending = await listGroupInvitations(selectedGroup.id);
      setGroupInvitations(pending);
      setFeedback(`Invitation created for ${invitation.invitedMobile}. Share the WhatsApp link below.`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not create the invitation.");
    } finally {
      setWorking(false);
    }
  }

  async function handleAcceptInvitation(invitation: GroupInvitation) {
    setWorking(true);
    setError(null);
    try {
      await acceptInvitation(invitation.id);
      await refreshGroups(invitation.groupId);
      setFeedback(`You joined "${invitation.groupName}".`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not accept the invitation.");
    } finally {
      setWorking(false);
    }
  }

  async function handleRejectInvitation(invitation: GroupInvitation) {
    setWorking(true);
    setError(null);
    try {
      await rejectInvitation(invitation.id);
      setMyInvitations((current) => current.filter((item) => item.id !== invitation.id));
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not reject the invitation.");
    } finally {
      setWorking(false);
    }
  }

  async function refreshSelectedGroup() {
    if (!selectedGroup) return;
    const id = selectedGroup.id;
    await refreshGroups(id);
    const [nextMembers, nextBalances, nextReport, nextSettlements] = await Promise.all([
      listGroupMembers(id),
      getGroupBalances(id),
      getGroupReport(id),
      listSettlements(id),
    ]);
    setMembers(nextMembers);
    setBalances(nextBalances);
    setReport(nextReport);
    setSettlements(nextSettlements);
  }

  async function handleRemoveMember(member: GroupMember) {
    if (!selectedGroup) return;
    setWorking(true);
    setError(null);
    try {
      await removeGroupMember(selectedGroup.id, member.userId);
      await refreshSelectedGroup();
      setFeedback(`${member.phoneNumber} was removed from the group.`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not remove the group member.");
    } finally {
      setWorking(false);
    }
  }

  async function handleRoleChange(member: GroupMember, role: GroupRole) {
    if (!selectedGroup) return;
    setWorking(true);
    setError(null);
    try {
      await setGroupMemberRole(selectedGroup.id, member.userId, role);
      await refreshSelectedGroup();
      setFeedback(`Updated ${member.phoneNumber}'s group role.`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not update the member role.");
    } finally {
      setWorking(false);
    }
  }

  async function handleLeaveGroup() {
    if (!selectedGroup) return;
    setWorking(true);
    setError(null);
    try {
      await leaveGroup(selectedGroup.id);
      await refreshGroups();
      setFeedback(`You left "${selectedGroup.name}".`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not leave the group.");
    } finally {
      setWorking(false);
    }
  }

  async function handleArchiveGroup() {
    if (!selectedGroup) return;
    setWorking(true);
    setError(null);
    try {
      await archiveGroup(selectedGroup.id);
      await refreshGroups();
      setFeedback(`Archived "${selectedGroup.name}".`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not archive the group.");
    } finally {
      setWorking(false);
    }
  }

  async function handleRecordSettlement(balance: Balance) {
    if (!selectedGroup || !currentUserId) return;
    const amount = Math.min(Math.abs(currentBalance), balance.balance);
    if (amount <= 0) return;
    setWorking(true);
    setError(null);
    try {
      await recordSettlement(selectedGroup.id, {
        paidBy: currentUserId,
        paidTo: balance.userId,
        amount: Number(amount.toFixed(2)),
        description: "Recorded from group balances",
      });
      await refreshSelectedGroup();
      setFeedback(`Recorded a ${formatCurrency(amount)} settlement.`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not record the settlement.");
    } finally {
      setWorking(false);
    }
  }

  function getInvitationLink(token: string): string {
    const configuredAppUrl = import.meta.env.VITE_PUBLIC_APP_URL?.trim();
    const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
    const appUrl = configuredAppUrl || (isLocalHost ? PRODUCTION_APP_URL : window.location.origin);
    const url = new URL("/login", appUrl);
    url.searchParams.set("invite", token);
    return url.toString();
  }

  async function copyInvitationLink() {
    if (!createdInvitation) return;
    try {
      await navigator.clipboard.writeText(getInvitationLink(createdInvitation.invitationToken));
      setFeedback("Invitation link copied.");
    } catch {
      setError("Could not copy the invitation link. Select and copy it manually.");
    }
  }

  return (
    <div className="mt-8 space-y-5">
      {error ? <Alert onDismiss={() => setError(null)}>{error}</Alert> : null}
      {feedback ? <Alert tone="info" onDismiss={() => setFeedback(null)}>{feedback}</Alert> : null}

      <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">Your spaces</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-ink">Groups and shared expenses</h2>
            <p className="mt-1 text-sm text-slate-600">
              Each group has separate members, expenses, balances, and receipts.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:min-w-64 sm:flex-row">
            {groups.length > 0 ? (
              <select
                aria-label="Select group"
                value={selectedGroupId}
                onChange={(event) => {
                  setSelectedGroupId(event.target.value);
                  setCreatedInvitation(null);
                  setError(null);
                }}
                className="h-11 min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 text-sm text-ink outline-none focus:border-harbor"
              >
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>{group.name}</option>
                ))}
              </select>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              onClick={() => setGroupFormOpen((open) => !open)}
              className="sm:w-auto sm:px-4"
            >
              {groupFormOpen ? "Close" : "Create group"}
            </Button>
          </div>
        </div>

        {groupFormOpen ? (
          <form onSubmit={handleCreateGroup} className="mt-5 grid gap-3 border-t border-black/5 pt-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Group name
              <input
                required
                maxLength={100}
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder="e.g. Greenview Flat"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/10 px-3 text-sm outline-none focus:border-harbor"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Type
              <select
                value={groupType}
                onChange={(event) => setGroupType(event.target.value as GroupType)}
                className="mt-1.5 h-11 w-full rounded-xl border border-black/10 bg-white px-3 text-sm outline-none focus:border-harbor"
              >
                {GROUP_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Description
              <textarea
                maxLength={500}
                value={groupDescription}
                onChange={(event) => setGroupDescription(event.target.value)}
                rows={2}
                className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus:border-harbor"
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Address (optional)
              <input
                maxLength={300}
                value={groupAddress}
                onChange={(event) => setGroupAddress(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-black/10 px-3 text-sm outline-none focus:border-harbor"
              />
            </label>
            <Button type="submit" loading={working} className="sm:col-span-2 sm:w-auto sm:px-6">
              Create group
            </Button>
          </form>
        ) : null}
      </section>

      {loading ? (
        <div className="h-28 animate-pulse rounded-3xl bg-white" aria-label="Loading groups" />
      ) : null}

      {myInvitations.length > 0 ? (
        <section className="rounded-3xl border border-teal-800/15 bg-teal-50/60 p-5">
          <h3 className="font-semibold text-ink">Group invitations</h3>
          <div className="mt-3 space-y-3">
            {myInvitations.map((invitation) => (
              <div key={invitation.id} className="flex flex-col gap-3 rounded-2xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-ink">{invitation.groupName}</p>
                  <p className="text-xs text-slate-500">Invitation for {invitation.invitedMobile}</p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" disabled={working} onClick={() => void handleAcceptInvitation(invitation)} className="h-10 w-auto px-4">
                    Accept
                  </Button>
                  <Button type="button" variant="secondary" disabled={working} onClick={() => void handleRejectInvitation(invitation)} className="h-10 w-auto px-4">
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {!loading && groups.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-slate-900/15 bg-white px-6 py-10 text-center">
          <h3 className="text-lg font-semibold text-ink">No groups yet</h3>
          <p className="mt-2 text-sm text-slate-600">
            Create a group or accept an invitation to start tracking shared expenses.
          </p>
        </section>
      ) : null}

      {selectedGroup ? (
        <>
          <section className="rounded-3xl bg-gradient-to-br from-[#071a17] via-[#0d302a] to-[#0a2320] p-5 text-white shadow-[0_24px_70px_-38px_rgba(11,31,28,0.65)] sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100">
                    {selectedGroup.groupType}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-teal-100">
                    {isGroupAdmin ? "Administrator" : "Member"}
                  </span>
                </div>
                <h2 className="mt-3 text-2xl font-bold tracking-tight">{selectedGroup.name}</h2>
                <p className="mt-1 text-sm text-teal-50/75">
                  {selectedGroup.description || "Shared expenses and balances for this group."}
                  {selectedGroup.address ? ` · ${selectedGroup.address}` : ""}
                </p>
              </div>
              <div className="text-sm text-teal-50/80 sm:text-right">
                <p className="font-semibold text-white">{selectedGroup.memberCount} active members</p>
                <p>{currentPhone}</p>
              </div>
            </div>
          </section>

          {isGroupAdmin && !isArchived ? (
            <section className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5">
                <h3 className="font-semibold text-ink">Invite a member</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter a 10-digit Indian mobile number or an international number with country code.
                </p>
                <form onSubmit={handleInvite} className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    required
                    aria-label="Mobile number to invite"
                    type="tel"
                    inputMode="tel"
                    value={invitePhone}
                    onChange={(event) => setInvitePhone(event.target.value)}
                    placeholder="9876543210 or +919876543210"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-black/10 px-3 text-sm outline-none focus:border-harbor"
                  />
                  <Button type="submit" loading={working} className="sm:w-auto sm:px-5">Invite</Button>
                </form>
                {createdInvitation ? (
                  <div className="mt-3 rounded-2xl bg-teal-50 p-3">
                    <p className="text-xs font-medium text-teal-900">
                      Send this link to {createdInvitation.invitedMobile}. They should open it and sign in with that number:
                    </p>
                    <a
                      href={`https://wa.me/${createdInvitation.invitedMobile.replace(/\D/g, "")}?text=${encodeURIComponent(
                        `You are invited to join "${selectedGroup.name}" on FlatWallet. Open this link and sign in with ${createdInvitation.invitedMobile} to join: ${getInvitationLink(createdInvitation.invitationToken)}`,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" />
                      Share invite on WhatsApp
                    </a>
                    <div className="mt-2 flex items-start gap-2">
                      <code className="min-w-0 flex-1 break-all rounded-lg bg-white p-2 text-xs text-slate-800">
                        {getInvitationLink(createdInvitation.invitationToken)}
                      </code>
                      <button
                        type="button"
                        onClick={() => void copyInvitationLink()}
                        aria-label="Copy invitation link"
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-teal-800/15 bg-white text-harbor hover:bg-teal-50"
                      >
                        <Clipboard className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : null}
                {groupInvitations.length > 0 ? (
                  <div className="mt-4 border-t border-black/5 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pending invitations</p>
                    {groupInvitations.map((invitation) => (
                      <div key={invitation.id} className="mt-2 flex items-center justify-between gap-2 text-sm">
                        <span className="truncate text-slate-700">{invitation.invitedMobile}</span>
                        <button
                          type="button"
                          disabled={working}
                          onClick={async () => {
                            try {
                              await cancelInvitation(selectedGroup.id, invitation.id);
                              setGroupInvitations((items) => items.filter((item) => item.id !== invitation.id));
                            } catch (reason: unknown) {
                              setError(reason instanceof Error ? reason.message : "Could not cancel invitation.");
                            }
                          }}
                          className="text-xs font-semibold text-rose-700 hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-ink">Group members</h3>
                  {detailsLoading ? <span className="text-xs text-slate-500">Loading…</span> : null}
                </div>
                <div className="mt-3 divide-y divide-black/5">
                  {members.map((member) => (
                    <div key={member.userId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {member.phoneNumber}{member.userId === currentUserId ? " (you)" : ""}
                        </p>
                        <p className="text-xs text-slate-500">
                          Joined {new Date(member.joinedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <select
                          aria-label={`Role for ${member.phoneNumber}`}
                          disabled={working || member.userId === currentUserId}
                          value={member.role}
                          onChange={(event) => void handleRoleChange(member, event.target.value as GroupRole)}
                          className="h-9 rounded-lg border border-black/10 bg-white px-2 text-xs"
                        >
                          <option value="ADMIN">Admin</option>
                          <option value="MEMBER">Member</option>
                        </select>
                        {member.userId !== currentUserId ? (
                          <button
                            type="button"
                            disabled={working}
                            onClick={() => void handleRemoveMember(member)}
                            className="text-xs font-semibold text-rose-700 hover:underline"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          {detailsLoading ? (
            <div className="h-40 animate-pulse rounded-3xl border border-slate-900/[0.06] bg-white" aria-label="Loading group details" />
          ) : (
            <ExpenseSection
              defaultPaidBy={defaultPaidBy}
              isAdmin={isSystemAdmin}
              groupId={selectedGroup.id}
              groupName={selectedGroup.name}
              groupRole={selectedGroup.currentUserRole}
              groupMembers={members}
              currentUserId={currentUserId}
              readOnly={isArchived}
            />
          )}

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5">
              <h3 className="font-semibold text-ink">Balances</h3>
              <p className="mt-1 text-sm text-slate-500">Positive balances are owed to that member; negative balances are owed by them.</p>
              <div className="mt-4 space-y-3">
                {balances.map((balance) => (
                  <div key={balance.userId} className="flex items-center justify-between gap-3">
                    <span className="truncate text-sm text-slate-700">
                      {balance.phoneNumber}{balance.userId === currentUserId ? " (you)" : ""}
                    </span>
                    <span className={`shrink-0 text-sm font-semibold tabular-nums ${balance.balance < 0 ? "text-rose-700" : "text-emerald-700"}`}>
                      {formatCurrency(Math.abs(balance.balance))} {balance.balance < 0 ? "owes" : "is owed"}
                    </span>
                  </div>
                ))}
                {balances.length === 0 && !detailsLoading ? (
                  <p className="text-sm text-slate-500">Balances will appear after group expenses are added.</p>
                ) : null}
              </div>
              {!isArchived && currentBalance < 0 && otherPositiveBalances.length > 0 ? (
                <div className="mt-4 border-t border-black/5 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Record a payment you made</p>
                  {otherPositiveBalances.map((balance) => {
                    const amount = Math.min(Math.abs(currentBalance), balance.balance);
                    return (
                      <div key={balance.userId} className="mt-2 flex items-center justify-between gap-3">
                        <span className="text-sm text-slate-700">
                          {formatCurrency(amount)} to {balance.phoneNumber}
                        </span>
                        <button
                          type="button"
                          disabled={working}
                          onClick={() => void handleRecordSettlement(balance)}
                          className="text-xs font-semibold text-harbor hover:underline"
                        >
                          Mark paid
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5">
              <h3 className="font-semibold text-ink">Group report</h3>
              {report ? (
                <>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-slate-500">Total expenses</p>
                      <p className="mt-1 text-2xl font-bold text-ink">{formatCurrency(report.totalSpent)}</p>
                    </div>
                    <p className="text-sm text-slate-500">{report.expenseCount} entries</p>
                  </div>
                  <div className="mt-4 space-y-2 border-t border-black/5 pt-3">
                    {Object.entries(report.categoryTotals).map(([category, amount]) => (
                      <div key={category} className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">{category}</span>
                        <span className="font-medium text-ink">{formatCurrency(amount)}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : <p className="mt-2 text-sm text-slate-500">Loading report…</p>}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-5">
            <h3 className="font-semibold text-ink">Settlement history</h3>
            {settlements.length > 0 ? (
              <div className="mt-3 divide-y divide-black/5">
                {settlements.map((settlement) => (
                  <div key={settlement.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                    <p className="text-sm text-slate-700">
                      {members.find((member) => member.userId === settlement.paidBy)?.phoneNumber ?? "Member"} paid{" "}
                      {members.find((member) => member.userId === settlement.paidTo)?.phoneNumber ?? "Member"}
                    </p>
                    <p className="text-sm font-semibold text-ink">
                      {formatCurrency(settlement.amount)} · {settlement.status.toLowerCase()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No settlements recorded yet.</p>
            )}
          </section>

          <div className="flex flex-wrap justify-end gap-2">
            {!isArchived && !isGroupAdmin ? (
              <Button type="button" variant="secondary" disabled={working} onClick={() => void handleLeaveGroup()} className="w-auto px-4">
                Leave group
              </Button>
            ) : !isArchived ? (
              <Button type="button" variant="secondary" disabled={working} onClick={() => void handleArchiveGroup()} className="w-auto px-4">
                Archive group
              </Button>
            ) : null}
          </div>

          {canShowSystemAdmin ? (
            <Suspense fallback={<div className="h-40 animate-pulse rounded-3xl bg-white" />}>
              <AdminPanel currentPhone={currentPhone} />
            </Suspense>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
