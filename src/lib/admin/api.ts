/**
 * The backend admin service (`api.rayenx.ir/api/admin`, OpenAPI at `/api/admin/openapi/v1.json`), reached
 * through this app's `/api/admin/*` door, which adds the admin token from the httpOnly cookie.
 * Every response is parsed here before the UI sees it. The int32 fields come as a number or a numeric string.
 */
import { z } from "zod";
import { UtcString } from "@/lib/utc";

const int = z.coerce.number().int();

export const AdminMe = z.object({ id: z.string(), username: z.string(), permissions: z.array(z.string()), mustChangePassword: z.boolean() });
export type AdminMe = z.infer<typeof AdminMe>;

export const AdminAccount = z.object({
  id: z.string(),
  username: z.string(),
  permissions: z.array(z.string()),
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
  createdAtUtc: UtcString,
});
export type AdminAccount = z.infer<typeof AdminAccount>;
export const AdminAccounts = z.array(AdminAccount);

/** A new admin, or a reset: the one time the password is ever shown. */
export const CreatedAdmin = z.object({ id: z.string(), username: z.string(), password: z.string() });
export const UpdatedAdmin = z.object({ id: z.string(), password: z.string().nullable() });

export const AUDIT_OUTCOMES = ["Succeeded", "Rejected", "Failed"] as const;
export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];

export const AuditAction = z.object({
  id: z.string(),
  adminId: z.string(),
  adminUsername: z.string(),
  command: z.string(),
  permission: z.string().nullable(),
  target: z.string().nullable(),
  payload: z.string().nullable(),
  outcome: z.enum(AUDIT_OUTCOMES),
  error: z.string().nullable(),
  durationMs: int,
  occurredAtUtc: UtcString,
});
export type AuditAction = z.infer<typeof AuditAction>;
export const AuditPage = z.object({ actions: z.array(AuditAction), nextAfterId: z.string().nullable() });
export type AuditPage = z.infer<typeof AuditPage>;

export const AdminTeam = z.object({
  id: int,
  name: z.string(),
  persianName: z.string().nullable(),
  persianNamePinned: z.boolean(),
  code: z.string().nullable(),
  country: z.string().nullable(),
  logo: z.string().nullable(),
});
export type AdminTeam = z.infer<typeof AdminTeam>;
export const TeamPage = z.object({ teams: z.array(AdminTeam), nextAfterId: int.nullable() });
export type TeamPage = z.infer<typeof TeamPage>;

export const PersianNameResult = z.object({ oldName: z.string().nullable(), newName: z.string().nullable() });

export const AdminCompetition = z.object({
  id: int,
  name: z.string(),
  persianName: z.string().nullable(),
  type: z.string(),
  country: z.string().nullable(),
  logo: z.string().nullable(),
  countryFlag: z.string().nullable(),
  isEnabled: z.boolean(),
  priority: int,
});
export type AdminCompetition = z.infer<typeof AdminCompetition>;
/** Competitions come in numbered pages with a total, unlike teams' cursor. */
export const CompetitionPage = z.object({ items: z.array(AdminCompetition), page: int, pageSize: int, totalCount: int });
export type CompetitionPage = z.infer<typeof CompetitionPage>;

export const AdminMatch = z.object({
  id: z.string(),
  competitionId: int,
  homeTeam: z.string(),
  awayTeam: z.string(),
  kickoffUtc: UtcString,
  status: z.string(),
  /** The coin multiplier of a big match (2 = "2x"); null = an ordinary match. */
  boost: int.nullable(),
});
export type AdminMatch = z.infer<typeof AdminMatch>;
export const MatchPage = z.object({ items: z.array(AdminMatch), page: int, pageSize: int, totalCount: int });
export type MatchPage = z.infer<typeof MatchPage>;
export const BoostResult = z.object({ matchId: z.string(), oldBoost: int.nullable(), newBoost: int.nullable() });

/** A player account as the admin service lists it. Suspended while `suspendedUntilUtc` is in the future. */
export const AdminUser = z.object({
  id: z.string(),
  username: z.string(),
  phoneNumber: z.string().nullable(),
  email: z.string().nullable(),
  registeredAtUtc: UtcString,
  suspendedUntilUtc: UtcString.nullable(),
  suspensionReason: z.string().nullable(),
});
export type AdminUser = z.infer<typeof AdminUser>;
export const UserPage = z.object({ items: z.array(AdminUser), page: int, pageSize: int, totalCount: int });
export type UserPage = z.infer<typeof UserPage>;
/** One thing a player did, from any service (`source`). `nextBefore` pages back in time; `unavailable` names the sources that didn't answer. */
export const UserActivityPage = z.object({
  items: z.array(z.object({ at: z.string(), source: z.string(), kind: z.string(), summary: z.string() })),
  nextBefore: z.string().nullable(),
  unavailable: z.array(z.string()),
});
export type UserActivityPage = z.infer<typeof UserActivityPage>;

/** Where an uploaded picture now lives. */
export const UploadedImage = z.object({ url: z.string() });

/** A Home banner. `colors` is [ground, ink, accent]; `sortOrder` is its place in Home's row. */
export const AdminBanner = z.object({
  id: z.string(),
  partner: z.string().nullable(),
  badges: z.array(z.string()),
  headline: z.string(),
  body: z.string().nullable(),
  cta: z.string(),
  href: z.string(),
  isExternal: z.boolean(),
  colors: z.array(z.string()),
  image: z.string().nullable(),
  sortOrder: int,
  isActive: z.boolean(),
});
export type AdminBanner = z.infer<typeof AdminBanner>;
export const AdminBanners = z.array(AdminBanner);
/** What a create or an edit sends (every field, as the backend wants): the banner minus its id and place. */
export type BannerFields = Omit<AdminBanner, "id" | "sortOrder">;

/** A shop item's two drawn colours (the backend keeps just these two; the drawn design comes from the item's category). */
export const ShopLook = z.object({ primary: z.string(), secondary: z.string() });
export type ShopLook = z.infer<typeof ShopLook>;
export const AdminShopItem = z.object({
  id: z.string(),
  slot: z.string(),
  nameEn: z.string(),
  nameFa: z.string(),
  detailEn: z.string().nullable(),
  detailFa: z.string().nullable(),
  look: ShopLook.nullable(),
  imageUrl: z.string().nullable(),
  price: z.coerce.number().int(),
  requiredLevel: int,
  isActive: z.boolean(),
  sortOrder: int,
  addedAtUtc: UtcString,
  updatedAtUtc: UtcString,
});
export type AdminShopItem = z.infer<typeof AdminShopItem>;
export const ShopPage = z.object({ items: z.array(AdminShopItem), page: int, pageSize: int, totalCount: int });
export type ShopPage = z.infer<typeof ShopPage>;
/** What an edit sends (every field, as the PUT wants): the item minus its id, slot and dates. */
export type ShopFields = Pick<AdminShopItem, "nameEn" | "nameFa" | "detailEn" | "detailFa" | "look" | "imageUrl" | "price" | "requiredLevel" | "isActive" | "sortOrder">;

/** The list doesn't carry the score, so the PUT's answer (old and new) is the only place it shows. */
export const PopularityResult = z.object({ oldScore: z.coerce.number(), newScore: z.coerce.number() });

/** One daily question; `correctOption` is the 0-based index into `options`. */
export const AdminQuestion = z.object({
  id: z.string(),
  text: z.string(),
  options: z.array(z.string()),
  correctOption: int,
  isActive: z.boolean(),
  createdAtUtc: UtcString,
  updatedAtUtc: UtcString,
});
export type AdminQuestion = z.infer<typeof AdminQuestion>;
export const AdminQuestionPage = z.object({ items: z.array(AdminQuestion), page: int, pageSize: int, total: int });
export type AdminQuestionPage = z.infer<typeof AdminQuestionPage>;
/** What a create or an edit sends: the question's fields, without its id or dates. */
export type QuestionFields = Pick<AdminQuestion, "text" | "options" | "correctOption" | "isActive">;

/** The daily quiz's schedule: coins per right answer, the round times and the zone they run in. */
export const AdminQuizSettings = z.object({
  coinsPerCorrectAnswer: int,
  slots: z.array(z.string()),
  timeZoneId: z.string(),
});
export type AdminQuizSettings = z.infer<typeof AdminQuizSettings>;

export const AdminQuestionImport = z.object({
  imported: int,
  rejected: z.array(z.object({ row: int, reason: z.string() })),
});
export type AdminQuestionImport = z.infer<typeof AdminQuestionImport>;

export const AdminEngagementSummary = z.object({
  roundsOpened: int,
  roundsCompleted: int,
  served: int,
  answered: int,
  correct: int,
  rightRate: z.coerce.number(),
  uniquePlayers: int,
});
export type AdminEngagementSummary = z.infer<typeof AdminEngagementSummary>;

export const AdminQuestionEngagement = z.object({
  questionId: z.string(),
  text: z.string(),
  isActive: z.boolean(),
  served: int,
  answered: int,
  correct: int,
  rightRate: z.coerce.number(),
});
export type AdminQuestionEngagement = z.infer<typeof AdminQuestionEngagement>;
export const AdminQuestionEngagementPage = z.object({ items: z.array(AdminQuestionEngagement), page: int, pageSize: int, total: int });
export type AdminQuestionEngagementPage = z.infer<typeof AdminQuestionEngagementPage>;

/** A note a player sent from the About page. */
export const AdminFeedback = z.object({
  id: z.string(),
  userId: z.string(),
  username: z.string(),
  text: z.string(),
  contact: z.string().nullable(),
  submittedAtUtc: UtcString,
});
export type AdminFeedback = z.infer<typeof AdminFeedback>;
export const FeedbackPage = z.object({ items: z.array(AdminFeedback), page: int, pageSize: int, total: int });
export type FeedbackPage = z.infer<typeof FeedbackPage>;

/** Coin ledger totals for a range: what went into player wallets, what left, and the net. */
export const AdminTreasuryKindTotal = z.object({
  currency: z.string(),
  kind: z.string(),
  isAppFlow: z.boolean(),
  credited: int,
  debited: int,
  net: int,
  entryCount: int,
});
export type AdminTreasuryKindTotal = z.infer<typeof AdminTreasuryKindTotal>;

export const AdminTreasuryDayTotal = z.object({
  date: z.string(),
  currency: z.string(),
  credited: int,
  debited: int,
  net: int,
  entryCount: int,
});
export type AdminTreasuryDayTotal = z.infer<typeof AdminTreasuryDayTotal>;

export const AdminTreasuryReport = z.object({
  from: z.string(),
  to: z.string(),
  totalCredited: int,
  totalDebited: int,
  netChange: int,
  entryCount: int,
  kinds: z.array(AdminTreasuryKindTotal),
  days: z.array(AdminTreasuryDayTotal),
});
export type AdminTreasuryReport = z.infer<typeof AdminTreasuryReport>;

/** One wallet movement. `amount` is signed (positive credited, negative debited). */
export const AdminTreasuryEntry = z.object({
  id: int,
  userId: z.string(),
  occurredAtUtc: UtcString,
  currency: z.string(),
  kind: z.string(),
  amount: int,
  balanceAfter: int,
  title: z.string(),
  context: z.string().nullable(),
});
export type AdminTreasuryEntry = z.infer<typeof AdminTreasuryEntry>;

export const AdminTreasuryEntryPage = z.object({
  items: z.array(AdminTreasuryEntry),
  nextCursor: int.nullable(),
});
export type AdminTreasuryEntryPage = z.infer<typeof AdminTreasuryEntryPage>;

/** A first-week starter mission; `metric` is the action the server counts. */
export const AdminMission = z.object({
  id: z.string(),
  titleEn: z.string(),
  titleFa: z.string(),
  metric: z.string(),
  target: int,
  rewardCoins: int,
  sortOrder: int,
  isActive: z.boolean(),
  createdAtUtc: UtcString,
  updatedAtUtc: UtcString,
});
export type AdminMission = z.infer<typeof AdminMission>;
export const MissionPage = z.object({ items: z.array(AdminMission), page: int, pageSize: int, total: int });
export type MissionPage = z.infer<typeof MissionPage>;
/** What a create or an edit sends: the mission's fields, without its id or dates. */
export type MissionFields = Pick<AdminMission, "titleEn" | "titleFa" | "metric" | "target" | "rewardCoins" | "sortOrder" | "isActive">;

export type AdminErrorCode = "unauthorized" | "forbidden" | "not_found" | "bad_request" | "conflict" | "too_large" | "offline" | "server" | "invalid_response";

export class AdminApiError extends Error {
  constructor(
    public code: AdminErrorCode,
    public status = 0,
    /** What the backend said was wrong, as it wrote it (a validation message). Only for 4xx. */
    public detail?: string,
  ) {
    super(code);
    this.name = "AdminApiError";
  }
}

const CODES: Record<number, AdminErrorCode> = { 400: "bad_request", 401: "unauthorized", 403: "forbidden", 404: "not_found", 409: "conflict", 413: "too_large", 422: "bad_request" };

/** The first human sentence in an error body: ASP.NET validation `errors`, else `detail`, `message`, `error` or `title`. */
export function problemText(body: unknown): string | undefined {
  if (typeof body === "string") return body.trim().slice(0, 200) || undefined;
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const fromErrors = b.errors && typeof b.errors === "object" ? Object.values(b.errors).flat().find((m): m is string => typeof m === "string" && !!m.trim()) : undefined;
  return [fromErrors, b.detail, b.message, b.error, b.title].map((m) => (typeof m === "string" ? m.trim() : "")).find(Boolean)?.slice(0, 200);
}

/** One admin call. With a `schema` the body is parsed; without, any 2xx is enough (204s). */
export async function adminFetch<T>(path: string, init: { method?: string; body?: unknown; schema?: z.ZodType<T> } = {}): Promise<T> {
  const { method = "GET", body, schema } = init;
  // a FormData goes as it is: the browser writes the multipart boundary into the content type itself
  const form = body instanceof FormData;
  const res = await fetch(`/api/admin/${path}`, {
    method,
    headers: body === undefined || form ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  }).catch(() => null);
  if (!res) throw new AdminApiError("offline");
  if (!res.ok) {
    const code = CODES[res.status] ?? (res.status === 502 ? "offline" : "server");
    // a refusal says why (a rule the form can't know); a 5xx body is the server's business, not the admin's
    const detail = ["bad_request", "conflict"].includes(code) ? problemText(await res.json().catch(() => null)) : undefined;
    throw new AdminApiError(code, res.status, detail);
  }
  if (!schema) return undefined as T;
  const parsed = schema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new AdminApiError("invalid_response", res.status);
  return parsed.data;
}

/** `?a=1&b=x`, skipping empty values. */
export function query(params: Record<string, string | number | boolean | null | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** What the admin reads when a call fails. */
export function adminErrorText(e: unknown) {
  const code = e instanceof AdminApiError ? e.code : "server";
  // the backend's own words, isolated so its English doesn't scramble the Persian around it
  if (e instanceof AdminApiError && e.detail) return `سرور قبول نکرد: \u2068${e.detail}\u2069`;
  return {
    unauthorized: "نشستت تموم شده. دوباره وارد شو.",
    forbidden: "اجازهٔ این کار را نداری.",
    not_found: "پیدا نشد. شاید یکی دیگه عوضش کرده.",
    bad_request: "سرور این را قبول نکرد. ورودی‌ها را چک کن.",
    conflict: "این با تغییر دیگه‌ای جور درنمیاد. صفحه را تازه کن و دوباره امتحان کن.",
    too_large: "حجم چیزی که فرستادی برای سرور زیاده. کوچیک‌ترش کن.",
    offline: "به سرور وصل نشد. اینترنت را چک کن و دوباره امتحان کن.",
    server: "سرور خطا داد. کمی بعد دوباره امتحان کن.",
    invalid_response: "جواب سرور عجیب بود. دوباره امتحان کن.",
  }[code];
}
