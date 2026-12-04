import type { Metadata } from "next";

import { JoinLanding } from "@/components/footon/join-landing";

const title = "دعوت به چالش لاکی فن";
const description = "بیا با هم پیش‌بینی کنیم! فوتبال رو زنده با دوستات پیش‌بینی کن. رایگانه.";

/** What Telegram (and other chats) show when an invite link is pasted: the Lucky Fan banner, not the login page. */
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "fa_IR", siteName: "لاکی فن", images: [{ url: "/og/invite-ticket.png", width: 1200, height: 630, alt: title }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og/invite-ticket.png"] },
};

export function generateStaticParams() {
  return [{ code: "demo" }];
}

/** Where an invite link lands: see the challenge you were asked into, then join it. Needs a session (the proxy sends you to login and back). */
export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  return <JoinLanding code={decodeURIComponent(code)} />;
}
