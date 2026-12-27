"use client";

import { useEffect } from "react";
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";

import {
  AdminAccounts,
  AdminEngagementSummary,
  AdminQuestion,
  AdminQuestionEngagementPage,
  AdminQuestionImport,
  AdminQuestionPage,
  AdminQuizSettings,
  BoostResult,
  MatchPage,
  CompetitionPage,
  AdminCompetition,
  AdminBanner,
  AdminBanners,
  AdminUser,
  AdminMission,
  FeedbackPage,
  MissionPage,
  UploadedImage,
  UserActivityPage,
  UserPage,
  type BannerFields,
  type QuestionFields,
  type MissionFields,
  AdminShopItem,
  AdminTreasuryEntryPage,
  AdminTreasuryReport,
  ShopPage,
  type ShopFields,
  AdminApiError,
  AdminMe,
  AuditPage,
  CreatedAdmin,
  PersianNameResult,
  PopularityResult,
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
  useEffect(() => {
    // a full load (like signing out): no stale admin data stays in memory, and the soft navigation can't stall
    if (error instanceof AdminApiError && error.code === "unauthorized") window.location.replace(`/admin/login?next=${encodeURIComponent(location.pathname)}`);
  }, [error]);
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

/** Scores seen this session (from saves), so reopening a team shows its last known score. */
const popularityKey = (teamId: number) => ["admin", "team-popularity", teamId] as const;

export function useKnownPopularity(teamId: number) {
  const qc = useQueryClient();
  return qc.getQueryData<number>(popularityKey(teamId)) ?? null;
}

export function useSetPopularity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ teamId, popularityScore }: { teamId: number; popularityScore: number | null }) =>
      adminFetch(`teams/${teamId}/popularity-score`, { method: "PUT", body: { popularityScore }, schema: PopularityResult }),
    onSuccess: (res, { teamId }) => qc.setQueryData(popularityKey(teamId), res.newScore),
  });
}

/**
 * A team's logo for the matches table. A match only carries the team's name, so this looks the name up in the
 * teams list (once per name, then cached) and keeps an exact match on the feed name or the Persian name.
 */
export function useTeamBadge(name: string) {
  return useQuery({
    queryKey: ["admin", "team-badge", name],
    queryFn: async () => {
      const res = await adminFetch(`teams${query({ search: name, limit: 5 })}`, { schema: TeamPage });
      const key = name.trim().toLowerCase();
      const hit = res.teams.find((t) => t.name.toLowerCase() === key || t.persianName?.toLowerCase() === key);
      return hit ? { logo: hit.logo, code: hit.code } : null;
    },
    staleTime: 60 * 60_000,
    retry: noRetryOnAuth,
  });
}

// ---- competitions

/** Competitions per page. */
export const COMPETITIONS_PAGE_SIZE = 10;
export type CompetitionFilter = { search: string; enabled: boolean | null; page: number };

export function useAdminCompetitions(f: CompetitionFilter) {
  const q = useQuery({
    queryKey: ["admin", "competitions", f.search, f.enabled, f.page],
    queryFn: () =>
      adminFetch(`competitions${query({ search: f.search, enabled: f.enabled ?? undefined, page: f.page, pageSize: COMPETITIONS_PAGE_SIZE })}`, { schema: CompetitionPage }),
    // keep the old rows on screen while the next page or search loads
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** Both competition writes answer with the whole competition: patch it into every cached page. */
function useCompetitionWrite<V>(call: (v: V) => Promise<AdminCompetition>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: call,
    onSuccess: (c) => {
      qc.setQueriesData<CompetitionPage>({ queryKey: ["admin", "competitions"] }, (data) => data && { ...data, items: data.items.map((x) => (x.id === c.id ? c : x)) });
      qc.invalidateQueries({ queryKey: ["admin", "competitions"], refetchType: "none" });
    },
  });
}

export const useSetCompetitionName = () =>
  useCompetitionWrite(({ id, persianName }: { id: number; persianName: string | null }) =>
    adminFetch(`competitions/${id}/persian-name`, { method: "PUT", body: { persianName }, schema: AdminCompetition }),
  );

export const useConfigureCompetition = () =>
  useCompetitionWrite(({ id, isEnabled, priority }: { id: number; isEnabled: boolean; priority: number }) =>
    adminFetch(`competitions/${id}`, { method: "PUT", body: { isEnabled, priority }, schema: AdminCompetition }),
  );

// ---- matches

export const MATCHES_PAGE_SIZE = 10;

export function useAdminMatches(f: { search: string; page: number }) {
  const q = useQuery({
    queryKey: ["admin", "matches", f.search, f.page],
    queryFn: () => adminFetch(`matches${query({ search: f.search, page: f.page, pageSize: MATCHES_PAGE_SIZE })}`, { schema: MatchPage }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** `boost: null` makes it an ordinary match again. The answer carries only the new value: patch it into every cached page. */
export function useSetMatchBoost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, boost }: { id: string; boost: number | null }) => adminFetch(`matches/${id}/boost`, { method: "PUT", body: { boost }, schema: BoostResult }),
    onSuccess: (res) => {
      qc.setQueriesData<MatchPage>({ queryKey: ["admin", "matches"] }, (data) => data && { ...data, items: data.items.map((m) => (m.id === res.matchId ? { ...m, boost: res.newBoost } : m)) });
      qc.invalidateQueries({ queryKey: ["admin", "matches"], refetchType: "none" });
    },
  });
}

// ---- shop

export const SHOP_PAGE_SIZE = 10;
export type ShopFilter = { search: string; active: boolean | null; page: number };

export function useAdminShop(f: ShopFilter) {
  const q = useQuery({
    queryKey: ["admin", "shop", f.search, f.active, f.page],
    queryFn: () => adminFetch(`shop/items${query({ search: f.search, active: f.active ?? undefined, page: f.page, pageSize: SHOP_PAGE_SIZE })}`, { schema: ShopPage }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** An edit answers with the whole item: patch it into every cached page. The server can't delete items, so "off" is how one leaves the shop. */
export function useSaveShopItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: ShopFields }) => adminFetch(`shop/items/${encodeURIComponent(id)}`, { method: "PUT", body: fields, schema: AdminShopItem }),
    onSuccess: (item) => {
      qc.setQueriesData<ShopPage>({ queryKey: ["admin", "shop"] }, (data) => data && { ...data, items: data.items.map((x) => (x.id === item.id ? item : x)) });
      qc.invalidateQueries({ queryKey: ["admin", "shop"], refetchType: "none" });
    },
  });
}

export function useCreateShopItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ShopFields & { id: string; slot: string }) => adminFetch("shop/items", { method: "POST", body, schema: AdminShopItem }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "shop"] }),
  });
}

// ---- banners

const BANNERS = ["admin", "banners"] as const;

/** Every banner, in Home's order, hidden ones too. */
export function useAdminBanners() {
  const q = useQuery({ queryKey: BANNERS, queryFn: async () => (await adminFetch("banners", { schema: AdminBanners })).toSorted((a, b) => a.sortOrder - b.sortOrder), retry: noRetryOnAuth });
  useSignOutOn401(q.error);
  return q;
}

/** Home reads the public list, so every banner write refreshes both. */
function useBannerWrite<V>(call: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: call,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: BANNERS }), qc.invalidateQueries({ queryKey: ["promos"] })]),
  });
}

export const useCreateBanner = () => useBannerWrite((body: BannerFields) => adminFetch("banners", { method: "POST", body, schema: AdminBanner }));
export const useSaveBanner = () => useBannerWrite(({ id, fields }: { id: string; fields: BannerFields }) => adminFetch(`banners/${id}`, { method: "PUT", body: fields, schema: AdminBanner }));
export const useDeleteBanner = () => useBannerWrite((id: string) => adminFetch(`banners/${id}`, { method: "DELETE" }));
/** `ids` is every banner id in the new order. */
export const useReorderBanners = () => useBannerWrite((ids: string[]) => adminFetch("banners/order", { method: "PUT", body: { ids } }));

/** Uploads a picture and answers with its link, to go in `image` / `imageUrl`. */
export function useUploadImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("file", file);
      return (await adminFetch("banners/images", { method: "POST", body, schema: UploadedImage })).url;
    },
  });
}

// ---- players

export const USERS_PAGE_SIZE = 10;

export function useAdminUsers(f: { search: string; page: number }) {
  const q = useQuery({
    queryKey: ["admin", "users", f.search, f.page],
    queryFn: () => adminFetch(`users${query({ search: f.search, page: f.page, pageSize: USERS_PAGE_SIZE })}`, { schema: UserPage }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** A player's activity, newest first; `nextBefore` is the cursor for older ones. */
export function useUserActivity(id: string) {
  const q = useInfiniteQuery({
    queryKey: ["admin", "user-activity", id],
    queryFn: ({ pageParam }) => adminFetch(`users/${id}/activity${query({ before: pageParam, limit: 20 })}`, { schema: UserActivityPage }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextBefore,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** `untilUtc: null` lifts the suspension. Both answer with the whole account: patch it into every cached page. */
export function useSetSuspension() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, untilUtc, reason }: { id: string; untilUtc: string | null; reason: string }) =>
      untilUtc === null
        ? adminFetch(`users/${id}/suspension`, { method: "DELETE", schema: AdminUser })
        : adminFetch(`users/${id}/suspension`, { method: "PUT", body: { untilUtc, reason: reason.trim() || null }, schema: AdminUser }),
    onSuccess: (user) => {
      qc.setQueriesData<UserPage>({ queryKey: ["admin", "users"] }, (data) => data && { ...data, items: data.items.map((x) => (x.id === user.id ? user : x)) });
      qc.invalidateQueries({ queryKey: ["admin", "users"], refetchType: "none" });
    },
  });
}

// ---- starter missions

export const MISSIONS_PAGE_SIZE = 10;
export type MissionFilter = { search: string; active: boolean | null; page: number };

export function useAdminMissions(f: MissionFilter) {
  const q = useQuery({
    queryKey: ["admin", "missions", f.search, f.active, f.page],
    queryFn: () =>
      adminFetch(`starter-missions${query({ search: f.search, active: f.active ?? undefined, page: f.page, pageSize: MISSIONS_PAGE_SIZE })}`, { schema: MissionPage }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** An edit answers with the whole mission: patch it into every cached page. */
export function useSaveMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: MissionFields }) =>
      adminFetch(`starter-missions/${encodeURIComponent(id)}`, { method: "PUT", body: fields, schema: AdminMission }),
    onSuccess: (item) => {
      qc.setQueriesData<MissionPage>({ queryKey: ["admin", "missions"] }, (data) =>
        data && { ...data, items: data.items.map((x) => (x.id === item.id ? item : x)) },
      );
      qc.invalidateQueries({ queryKey: ["admin", "missions"], refetchType: "none" });
    },
  });
}

export function useCreateMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fields: MissionFields) => adminFetch("starter-missions", { method: "POST", body: { id: null, ...fields }, schema: AdminMission }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "missions"] }),
  });
}

// ---- feedback

export const FEEDBACK_PAGE_SIZE = 10;

export function useAdminFeedback(page: number) {
  const q = useQuery({
    queryKey: ["admin", "feedback", page],
    queryFn: () => adminFetch(`feedback${query({ page, pageSize: FEEDBACK_PAGE_SIZE })}`, { schema: FeedbackPage }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

// ---- treasury

export type TreasuryFilter = { from: string; to: string; currency: string; kind: string };

export function useTreasuryReport(f: TreasuryFilter) {
  const q = useQuery({
    queryKey: ["admin", "treasury", "report", f.from, f.to, f.currency, f.kind],
    queryFn: () => adminFetch(`treasury/report${query({ from: f.from, to: f.to, currency: f.currency, kind: f.kind })}`, { schema: AdminTreasuryReport }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

export const TREASURY_ENTRIES_PAGE_SIZE = 10;

export function useTreasuryEntries(f: TreasuryFilter & { userId: string }) {
  const q = useInfiniteQuery({
    queryKey: ["admin", "treasury", "entries", f.from, f.to, f.currency, f.kind, f.userId],
    queryFn: ({ pageParam }) =>
      adminFetch(`treasury/entries${query({ from: f.from, to: f.to, currency: f.currency, kind: f.kind, userId: f.userId, cursor: pageParam, limit: TREASURY_ENTRIES_PAGE_SIZE })}`, {
        schema: AdminTreasuryEntryPage,
      }),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.nextCursor,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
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

// ---- daily questions

export const QUESTIONS_PAGE_SIZE = 10;
export const QUESTION_ENGAGEMENT_PAGE_SIZE = 5;

export function useAdminQuestions(f: { search: string; active: boolean | null; page: number }) {
  const q = useQuery({
    queryKey: ["admin", "questions", f.search, f.active, f.page],
    queryFn: () =>
      adminFetch(`questions${query({ search: f.search, active: f.active ?? undefined, page: f.page, pageSize: QUESTIONS_PAGE_SIZE })}`, { schema: AdminQuestionPage }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

/** An edit answers with the whole question: patch it into every cached page. */
export function useSaveQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: QuestionFields }) =>
      adminFetch(`questions/${encodeURIComponent(id)}`, { method: "PUT", body: fields, schema: AdminQuestion }),
    onSuccess: (item) => {
      qc.setQueriesData<AdminQuestionPage>({ queryKey: ["admin", "questions"] }, (data) =>
        data && { ...data, items: data.items.map((x) => (x.id === item.id ? item : x)) },
      );
      qc.invalidateQueries({ queryKey: ["admin", "questions"], refetchType: "none" });
    },
  });
}

export function useCreateQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fields: QuestionFields) => adminFetch("questions", { method: "POST", body: fields, schema: AdminQuestion }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "questions"] }),
  });
}

export function useDeleteQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminFetch(`questions/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ["admin", "questions"] }), qc.invalidateQueries({ queryKey: ["admin", "question-engagement"] })]),
  });
}

export function useQuestionSettings() {
  const q = useQuery({
    queryKey: ["admin", "question-settings"],
    queryFn: () => adminFetch("questions/settings", { schema: AdminQuizSettings }),
    staleTime: 60_000,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

export function useSaveQuestionSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminQuizSettings) => adminFetch("questions/settings", { method: "PUT", body, schema: AdminQuizSettings }),
    onSuccess: (settings) => qc.setQueryData(["admin", "question-settings"], settings),
  });
}

export function useImportQuestions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append("file", file);
      return adminFetch("questions/import", { method: "POST", body, schema: AdminQuestionImport });
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ["admin", "questions"] }), qc.invalidateQueries({ queryKey: ["admin", "question-engagement"] })]),
  });
}

export type EngagementRange = { from: string; to: string };

export function useQuestionEngagement(range: EngagementRange) {
  const q = useQuery({
    queryKey: ["admin", "question-engagement", "summary", range.from, range.to],
    queryFn: () => adminFetch(`questions/engagement${query(range)}`, { schema: AdminEngagementSummary }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}

export function useQuestionEngagementRows(range: EngagementRange, page: number) {
  const q = useQuery({
    queryKey: ["admin", "question-engagement", "rows", range.from, range.to, page],
    queryFn: () =>
      adminFetch(`questions/engagement/questions${query({ ...range, page, pageSize: QUESTION_ENGAGEMENT_PAGE_SIZE })}`, { schema: AdminQuestionEngagementPage }),
    placeholderData: keepPreviousData,
    retry: noRetryOnAuth,
  });
  useSignOutOn401(q.error);
  return q;
}
