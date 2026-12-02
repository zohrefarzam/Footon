"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";

import {
  AdminAccounts,
  AdminApiError,
  AdminMe,
  AuditPage,
  CreatedAdmin,
  PersianNameResult,
  TeamPage,
  UpdatedAdmin,
  adminFetch,
  query,
  type AuditOutcome,
  type AuditPage as AuditPageT,
} from "./api";

/** Teams per page: the same 10 rows as the other admin tables. */
export const TEAMS_PAGE_SIZE = 10;
/** Audit rows per "more". */
const AUDIT_PAGE_SIZE = 25;
const noRetryOnAuth = (n: number, e: unknown) => n < 1 && !(e instanceof AdminApiError && ["unauthorized", "forbidden", "not_found"].includes(e.code));

/** A 401 from any admin call means the token is gone: back to the login, coming back here after. */
export function useSignOutOn401(error: unknown) {
  const router = useRouter();
  useEffect(() => {
    if (error instanceof AdminApiError && error.code === "unauthorized") router.replace(`/admin/login?next=${encodeURIComponent(location.pathname)}`);
  }, [error, router]);
}

export const isForbidden = (e: unknown) => e instanceof AdminApiError && e.code === "forbidden";

export function useAdminMe() {
  const q = useQuery({ queryKey: ["admin", "me"], queryFn: () => adminFetch("me", { schema: AdminMe }), retry: noRetryOnAuth });
  useSignOutOn401(q.error);
  return q;
}

// ---- teams

export type TeamFilter = { search: string; missingOnly: boolean };
const teamsKey = (f: TeamFilter) => ["admin", "teams", f.search, f.missingOnly] as const;

export function useAdminTeams(f: TeamFilter) {
  const q = useInfiniteQuery({
    queryKey: teamsKey(f),
    queryFn: ({ pageParam }) =>
      adminFetch(`teams${query({ search: f.search, missingPersianOnly: f.missingOnly || undefined, afterId: pageParam, limit: TEAMS_PAGE_SIZE })}`, { schema: TeamPage }),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.nextAfterId,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

export function useSetPersianName() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ teamId, persianName }: { teamId: number; persianName: string | null }) =>
      adminFetch(`teams/${teamId}/persian-name`, { method: "PUT", body: { persianName }, schema: PersianNameResult }),
    onSuccess: (res, { teamId }) => {
      // patch every cached list in place (a manual name is pinned; clearing it unpins), then let the server re-sort
      qc.setQueriesData<InfiniteData<TeamPage>>({ queryKey: ["admin", "teams"] }, (data) =>
        data && {
          ...data,
          pages: data.pages.map((p) => ({
            ...p,
            teams: p.teams.map((t) => (t.id === teamId ? { ...t, persianName: res.newName, persianNamePinned: res.newName !== null } : t)),
          })),
        },
      );
      qc.invalidateQueries({ queryKey: ["admin", "teams"], refetchType: "none" });
    },
  });
}

// ---- admin accounts

const ADMINS = ["admin", "admins"] as const;

export function useAdmins() {
  const q = useQuery({ queryKey: ADMINS, queryFn: () => adminFetch("admins", { schema: AdminAccounts }), retry: noRetryOnAuth });
  useSignOutOn401(q.error);
  return q;
}

export function useCreateAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { username: string; permissions: string[] }) => adminFetch("admins", { method: "POST", body, schema: CreatedAdmin }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ADMINS }),
  });
}

export function useUpdateAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; permissions: string[] | null; isActive: boolean | null; resetPassword: boolean | null }) =>
      adminFetch(`admins/${id}`, { method: "PUT", body, schema: UpdatedAdmin }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ADMINS }),
  });
}

// ---- audit

export type AuditFilter = { adminId: string; command: string; outcome: AuditOutcome | "" };

export function useAudit(f: AuditFilter) {
  const q = useInfiniteQuery({
    queryKey: ["admin", "audit", f.adminId, f.command, f.outcome],
    queryFn: ({ pageParam }) => adminFetch(`audit${query({ ...f, afterId: pageParam, limit: AUDIT_PAGE_SIZE })}`, { schema: AuditPage }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextAfterId,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

// ---- password

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) => adminFetch("me/password", { method: "POST", body }),
  });
}

// ---- overview

const WINDOW_PAGE = 100;
const WINDOW_MAX_PAGES = 10;

/**
 * Every audit action of the last `days` days, for the overview's charts: pages through the log (newest first)
 * until it passes the window's start. Stops after `WINDOW_MAX_PAGES` and says so (`truncated`), so a very busy
 * log can't turn the overview into a thousand requests.
 */
export function useAuditWindow(days: number) {
  const q = useQuery({
    queryKey: ["admin", "audit-window", days],
    queryFn: async () => {
      const since = Date.now() - days * 24 * 60 * 60 * 1000;
      const actions: AuditPageT["actions"] = [];
      let afterId: string | null = null;
      for (let page = 0; page < WINDOW_MAX_PAGES; page++) {
        const res: AuditPageT = await adminFetch(`audit${query({ afterId, limit: WINDOW_PAGE })}`, { schema: AuditPage });
        const inWindow = res.actions.filter((a) => Date.parse(a.occurredAtUtc) >= since);
        actions.push(...inWindow);
        if (!res.nextAfterId || inWindow.length < res.actions.length) return { actions, truncated: false };
        afterId = res.nextAfterId;
      }
      return { actions, truncated: true };
    },
    staleTime: 60_000,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** Teams still without a Persian name: up to `limit`, and whether there are more past it. */
export function useMissingPersianCount(limit = 100) {
  const q = useQuery({
    queryKey: ["admin", "teams-missing", limit],
    queryFn: async () => {
      const res = await adminFetch(`teams${query({ missingPersianOnly: true, limit })}`, { schema: TeamPage });
      return { count: res.teams.length, more: res.nextAfterId !== null, sample: res.teams.slice(0, 3) };
    },
    staleTime: 60_000,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}
