import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIE } from "@/lib/server/admin-cookie";
import { ACCESS, ACCESS_EXP, REFRESH, needsRefresh, refreshIn, type CookieJar } from "@/lib/server/session";

/** Link-preview crawlers (Telegram, WhatsApp, X, Facebook, Slack...) have no session: let them read an invite page's tags. */
const PREVIEW_BOT = /TelegramBot|WhatsApp|facebookexternalhit|Twitterbot|Slackbot|Discordbot|LinkedInBot/i;

/** With a backend configured, every app screen needs a session (the refresh cookie set by `/api/auth/verify`). */
const BACKEND_ON = !!process.env.NEXT_PUBLIC_GAMIFICATION_API;

/**
 * Admin: every `/admin` page needs the admin cookie (the backend admin token, set by `/api/admin/session`), else `/admin/login`.
 * First run: send new players to the splash + onboarding.
 * `/welcome` sets `luckyfan_onboarded` when they claim coins or skip.
 * With a backend configured, signed-out players go to `/login` first, then on to onboarding,
 * then back to where they were headed (an invite link keeps its path in `?next=`).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") return NextResponse.next();
    // the cookie expires with the backend token; the panel layout asks the backend whether it still holds
    if (request.cookies.has(ADMIN_COOKIE)) return NextResponse.next();
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  if (pathname === "/login") {
    if (!BACKEND_ON || !request.cookies.has(REFRESH)) return NextResponse.next();
    // already signed in: back to where they were headed (same-site paths only)
    const next = request.nextUrl.searchParams.get("next");
    return NextResponse.redirect(new URL(next && /^\/(?![/\\])/.test(next) ? next : "/", request.url));
  }
  if (pathname.startsWith("/join/") && PREVIEW_BOT.test(request.headers.get("user-agent") ?? "")) return NextResponse.next();
  const toLogin = () => {
    const login = new URL("/login", request.url);
    // an invite link (or any deep link) comes back after login
    if (pathname !== "/") login.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  };
  // login comes first: claiming the starter coins and saving clubs need an account
  if (BACKEND_ON && !request.cookies.has(REFRESH)) return toLogin();

  // sliding session: a page load refreshes a token that's gone or about to run out, once,
  // before the page's own API calls go out with it
  const writes: [string, string, Parameters<CookieJar["set"]>[2]][] = [];
  let cleared = false;
  if (BACKEND_ON && needsRefresh(request.cookies)) {
    const jar: CookieJar = {
      get: (name) => request.cookies.get(name),
      set: (name, value, options) => {
        request.cookies.set(name, value); // server components in this request see the new token
        writes.push([name, value, options]);
      },
      delete: (name) => {
        request.cookies.delete(name);
        cleared = true;
      },
    };
    await refreshIn(jar);
  }
  const withCookies = (res: NextResponse) => {
    for (const [name, value, options] of writes) res.cookies.set(name, value, options);
    if (cleared) for (const name of [ACCESS, ACCESS_EXP, REFRESH]) res.cookies.delete(name);
    return res;
  };
  if (cleared) return withCookies(toLogin());

  // first run: onboarding comes before anything else once there is an account (so an invite link
  // goes login → onboarding → the invite); `/welcome` itself is the one page that stays reachable
  if (!request.cookies.has("luckyfan_onboarded") && pathname !== "/welcome" && (pathname === "/" || BACKEND_ON)) {
    const welcome = new URL("/welcome", request.url);
    if (pathname !== "/") welcome.searchParams.set("next", pathname + request.nextUrl.search);
    return withCookies(NextResponse.redirect(welcome));
  }
  return withCookies(writes.length ? NextResponse.next({ request: { headers: request.headers } }) : NextResponse.next());
}

export const config = {
  // everything except the styleguide screen, the API door, Next internals and files (icons, fonts)
  matcher: "/((?!api|_next|styleguide|.*\\..*).*)",
};
