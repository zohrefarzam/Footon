import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIE } from "@/lib/server/admin-cookie";

/** Link-preview crawlers (Telegram, WhatsApp, X, Facebook, Slack...) have no session: let them read an invite page's tags. */
const PREVIEW_BOT = /TelegramBot|WhatsApp|facebookexternalhit|Twitterbot|Slackbot|Discordbot|LinkedInBot/i;

/** With a backend configured, every app screen needs a session (the refresh cookie set by `/api/auth/verify`). */
const BACKEND_ON = !!process.env.NEXT_PUBLIC_GAMIFICATION_API;

/**
 * Admin: every `/admin` page needs the admin cookie (the backend admin token, set by `/api/admin/session`), else `/admin/login`.
 * First run: send new players to the splash + onboarding.
 * `/welcome` sets `luckyfan_onboarded` when they claim coins or skip.
 * With a backend configured, signed-out players go to `/login` first, then on to onboarding.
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
  if (pathname.startsWith("/join/") && PREVIEW_BOT.test(request.headers.get("user-agent") ?? "")) return NextResponse.next();
  // login comes first: claiming the starter coins and saving clubs need an account
  if (BACKEND_ON && !request.cookies.has("lf_refresh")) {
    const login = new URL("/login", request.url);
    // an invite link (or any deep link) comes back after login
    if (pathname !== "/") login.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  if (pathname === "/" && !request.cookies.has("luckyfan_onboarded")) {
    return NextResponse.redirect(new URL("/welcome", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // everything except the login/styleguide screens, the API door, Next internals and files (icons, fonts)
  matcher: "/((?!api|_next|login|styleguide|.*\\..*).*)",
};
