import type { Metadata } from "next";
import { Lightbulb } from "lucide-react";

import { AboutStadiumArt, FeatureArt, type FeatureKind } from "@/components/footon/about-art";
import { AppShell } from "@/components/footon/app-shell";
import { BackButton } from "@/components/footon/back-button";
import { FeedbackForm } from "@/components/footon/feedback-form";
import { SectionHeading } from "@/components/footon/section-heading";
import { Winky } from "@/components/footon/winky";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "ما کی هستیم | لاکی فن",
  description: "دربارهٔ لاکی فن و فرستادن نظر و پیشنهاد.",
};

const WHAT_WE_DO: { kind: FeatureKind; title: string; body: string }[] = [
  { kind: "live", title: "زنده، وسط بازی", body: "حدس بزن گل می‌شه یا کرنر و همون لحظه جوابش را ببین." },
  { kind: "friends", title: "کل‌کل با دوستات", body: "یه لیگ کوچیک بساز و سر یه بازی صندوق بذار." },
  { kind: "trophy", title: "نشان و رتبه", body: "هر حدس درست امتیاز و نشان می‌آره، نه سکه." },
  { kind: "fair", title: "بازی، نه شرط‌بندی", body: "سکه‌ها پول واقعی نیستن و امتیاز خریدنی نیست." },
];

const CHIPS = ["رایگان", "با دوستات", "بدون شرط‌بندی"] as const;

export default function AboutPage() {
  return (
    <AppShell dock={false} className="gap-5 pt-3.5">
      <header className="flex h-11 items-center gap-3">
        <BackButton href="/me" />
        <h1 className="flex-1 text-center text-lg font-semibold">ما کی هستیم</h1>
        <span className="w-9" aria-hidden="true" />
      </header>

      {/* matchday poster: the stadium strip, the mascot overlapping it, then the promise */}
      <section className="relative -mx-5 overflow-hidden border-y border-line bg-surface">
        <AboutStadiumArt className="block h-[148px] w-full" />
        <div className="relative z-10 flex flex-col items-center px-5 pb-4 text-center">
          <Winky className="-mt-14 w-32" title="وینکی، مسکوت لاکی فن" />
          <p className="mt-2 font-display text-[42px] leading-none font-black">لاکی فن</p>
          <p className="mt-2.5 text-[15px] font-semibold">فوتبال را زنده با دوستات پیش‌بینی کن؛ رایگانه.</p>
          <p className="mx-auto mt-2 max-w-[35ch] text-[13px] leading-relaxed text-muted-foreground">
            لاکی فن یه وب‌اپ موبایلیه که لحظه‌های بازی را بین دوستات به حدس و کل‌کل تبدیل می‌کنه.
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2" aria-label="ویژگی‌های لاکی فن">
            {CHIPS.map((c) => (
              <li key={c} className="rounded-full border border-line-strong bg-surface-2 px-3.5 py-1.5 text-xs font-semibold text-foreground">
                {c}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="about-what" className="flex flex-col gap-3.5">
        <SectionHeading id="about-what" title="لاکی فن چیه؟" />
        <Card className="grid grid-cols-2 gap-px overflow-hidden border-line-strong bg-line">
          {WHAT_WE_DO.map(({ kind, title, body }) => (
            <div key={title} className="flex flex-col gap-3 bg-surface p-4">
              <FeatureArt kind={kind} />
              <div>
                <p className="text-[15px] leading-tight font-bold">{title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </Card>
      </section>

      <section id="feedback" aria-labelledby="about-feedback" className="flex scroll-mt-6 flex-col gap-3.5">
        <SectionHeading id="about-feedback" title="ارسال نظر و پیشنهاد" />
        <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.9} aria-hidden="true" />
          <span>هر چیزی که فکر می‌کنی بهتره بدونی؛ ایده، انتقاد یا یه مشکل توی بازی. پیامت می‌رسه به تیم لاکی فن.</span>
        </p>
        <FeedbackForm />
      </section>

      <p className="pb-2 text-center text-xs text-muted-foreground">لاکی فن • ساخته‌شده برای کل‌کل سر فوتبال</p>
    </AppShell>
  );
}
