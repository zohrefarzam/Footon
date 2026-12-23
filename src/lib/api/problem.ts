/**
 * The predictions service answers errors as RFC 7807 problem details
 * (`{ title, status, traceId }`, sometimes `detail` or `errors`). Keep that
 * payload on the ApiError so the UI can say what the server actually refused.
 */
import { ApiError } from "@/lib/gamification/api/client";

export type ApiProblem = { status: number; title?: string; detail?: string; traceId?: string };

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : undefined);

/** Reads an error response's body once; a body that isn't problem details leaves just the status. */
export async function readProblem(res: Response): Promise<ApiProblem> {
  const body: unknown = await res.json().catch(() => null);
  if (!body || typeof body !== "object") return { status: res.status };
  const b = body as Record<string, unknown>;
  const fromErrors =
    b.errors && typeof b.errors === "object"
      ? Object.values(b.errors as Record<string, unknown>)
          .flat()
          .find((m): m is string => typeof m === "string" && !!m.trim())
      : undefined;
  return {
    status: res.status,
    title: str(b.title),
    detail: str(fromErrors) ?? str(b.detail) ?? str(b.message),
    traceId: str(b.traceId),
  };
}

/** A failed response as an ApiError: status mapped to the shared codes, with the server's own reason attached. */
export async function responseError(res: Response): Promise<ApiError> {
  const problem = await readProblem(res);
  const code =
    res.status === 401
      ? "unauthorized"
      : res.status === 402
        ? "insufficient_balance"
        : res.status === 404
          ? "not_found"
          : res.status === 409
            ? "conflict"
            : "server";
  return new ApiError(code, problem.title ?? `HTTP ${res.status}`, problem);
}

const CONNECTION = "به سرور وصل نشد. اینترنتت را چک کن و دوباره امتحان کن.";
const SERVER = "سرور خطا داد. کمی بعد دوباره امتحان کن.";

/** What to tell the player about a failed call: the server's reason in Persian when it's a known one, else a plain fallback. */
export function errorText(e: unknown): string {
  if (!(e instanceof ApiError)) return SERVER;
  const p = e.problem;
  const said = `${p?.title ?? ""} ${p?.detail ?? ""}`;
  if (/match\b.*(locked|no longer)|no longer accepts picks/i.test(said)) return "این بازی قفل شده؛ دیگه پیش‌بینی قبول نمی‌کنه. یه بازی دیگه انتخاب کن.";
  if (/challenge\b.*(locked|closed|expired|cancell?ed|settled)/i.test(said)) return "این چالش بسته شده و دیگه قابل تغییر نیست.";
  if (/\balready\b.*\b(join(ed)?|in)\b/i.test(said)) return "قبلاً توی این چالش هستی.";
  if (/\balready\b.*\b(challenge|created)\b/i.test(said)) return "برای این بازی از قبل یه چالش داری.";
  if (/\b(full|at capacity)\b/i.test(said)) return "ظرفیت این چالش پره.";
  if (/insufficient|not enough/i.test(said)) return "سکه‌هات کافی نیست.";
  switch (e.code) {
    case "insufficient_balance":
      return "سکه‌هات کافی نیست.";
    case "unauthorized":
      return "نشستت تموم شده. دوباره وارد شو.";
    case "not_found":
      return "این مورد پیدا نشد؛ شاید حذف شده باشه.";
    case "offline":
      return CONNECTION;
    case "invalid_response":
      return "جواب سرور عجیب بود. دوباره امتحان کن.";
    case "conflict":
    case "server": {
      const status = p?.status;
      if (status === 502 || status === 503 || status === 504) return CONNECTION;
      // a refusal the form couldn't know says why; a 5xx body stays the server's business
      const reason = p?.detail ?? p?.title;
      if (reason && !/validation errors occurred/i.test(reason) && (e.code === "conflict" || status === 400 || status === 422)) {
        return `سرور قبول نکرد: \u2068${reason}\u2069`;
      }
      return SERVER;
    }
  }
}
