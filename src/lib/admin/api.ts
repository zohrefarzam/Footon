/**
 * The backend admin service (`api.rayenx.ir/api/admin`, OpenAPI at `/api/admin/openapi/v1.json`), reached
 * through this app's `/api/admin/*` door, which adds the admin token from the httpOnly cookie.
 * Every response is parsed here before the UI sees it. The int32 fields come as a number or a numeric string.
 */
import { z } from "zod";

const int = z.coerce.number().int();

export const AdminMe = z.object({ id: z.string(), username: z.string(), permissions: z.array(z.string()), mustChangePassword: z.boolean() });
export type AdminMe = z.infer<typeof AdminMe>;

export const AdminAccount = z.object({
  id: z.string(),
  username: z.string(),
  permissions: z.array(z.string()),
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
  createdAtUtc: z.string(),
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
  occurredAtUtc: z.string(),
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
  kickoffUtc: z.string(),
  status: z.string(),
  /** The coin multiplier of a big match (2 = "2x"); null = an ordinary match. */
  boost: int.nullable(),
});
export type AdminMatch = z.infer<typeof AdminMatch>;
export const MatchPage = z.object({ items: z.array(AdminMatch), page: int, pageSize: int, totalCount: int });
export type MatchPage = z.infer<typeof MatchPage>;
export const BoostResult = z.object({ matchId: z.string(), oldBoost: int.nullable(), newBoost: int.nullable() });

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
  addedAtUtc: z.string(),
  updatedAtUtc: z.string(),
});
export type AdminShopItem = z.infer<typeof AdminShopItem>;
export const ShopPage = z.object({ items: z.array(AdminShopItem), page: int, pageSize: int, totalCount: int });
export type ShopPage = z.infer<typeof ShopPage>;
/** What an edit sends (every field, as the PUT wants): the item minus its id, slot and dates. */
export type ShopFields = Pick<AdminShopItem, "nameEn" | "nameFa" | "detailEn" | "detailFa" | "look" | "imageUrl" | "price" | "requiredLevel" | "isActive" | "sortOrder">;

/** The list doesn't carry the score, so the PUT's answer (old and new) is the only place it shows. */
export const PopularityResult = z.object({ oldScore: z.coerce.number(), newScore: z.coerce.number() });

export type AdminErrorCode = "unauthorized" | "forbidden" | "not_found" | "bad_request" | "offline" | "server" | "invalid_response";

export class AdminApiError extends Error {
  constructor(
    public code: AdminErrorCode,
    public status = 0,
  ) {
    super(code);
    this.name = "AdminApiError";
  }
}

const CODES: Record<number, AdminErrorCode> = { 400: "bad_request", 401: "unauthorized", 403: "forbidden", 404: "not_found", 422: "bad_request" };

/** One admin call. With a `schema` the body is parsed; without, any 2xx is enough (204s). */
export async function adminFetch<T>(path: string, init: { method?: string; body?: unknown; schema?: z.ZodType<T> } = {}): Promise<T> {
  const { method = "GET", body, schema } = init;
  const res = await fetch(`/api/admin/${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  if (!res) throw new AdminApiError("offline");
  if (!res.ok) throw new AdminApiError(CODES[res.status] ?? (res.status === 502 ? "offline" : "server"), res.status);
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
  return {
    unauthorized: "نشستت تموم شده. دوباره وارد شو.",
    forbidden: "اجازهٔ این کار را نداری.",
    not_found: "پیدا نشد. شاید یکی دیگه عوضش کرده.",
    bad_request: "سرور این را قبول نکرد. ورودی‌ها را چک کن.",
    offline: "به سرور وصل نشد. اینترنت را چک کن و دوباره امتحان کن.",
    server: "سرور خطا داد. کمی بعد دوباره امتحان کن.",
    invalid_response: "جواب سرور عجیب بود. دوباره امتحان کن.",
  }[code];
}
