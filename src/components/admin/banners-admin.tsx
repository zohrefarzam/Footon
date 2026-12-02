"use client";

import { useId, useState } from "react";
import { Plus, X } from "lucide-react";

import { MAX_BADGES, PromoBanner } from "@/components/footon/promo-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNumber } from "@/lib/format";
import { upsert, useAdmin } from "@/lib/admin/store";
import type { Promo } from "@/lib/mock-data";
import { AdminPage, Chips, EditRow, EditSheet, ImageField, SwitchField, TextField } from "./kit";

const ARTS: { value: NonNullable<Promo["art"]>; label: string }[] = [
  { value: "trophy", label: "جام" },
  { value: "boot", label: "کفش" },
  { value: "screen", label: "تلویزیون" },
  { value: "none", label: "هیچی" },
];
const COLOR_LABELS = ["زمینه", "متن", "برچسب و نوار"];
const caption = (b: Promo) => [b.partner ? `تبلیغ ${b.partner}` : "بنر خود اپ", ...(b.badges ?? [])].join(" • ");


/** The chips on top of the banner: type one, Enter or «افزودن» adds it, ✕ removes it. */
function BadgesField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const full = value.length >= MAX_BADGES;
  const add = () => {
    const t = text.trim();
    if (!t || full || value.includes(t)) return;
    onChange([...value, t]);
    setText("");
  };
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        برچسب‌ها (تا {formatNumber(MAX_BADGES)} تا)
      </Label>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((b) => (
            <li key={b} className="flex h-8 items-center gap-1 rounded-full border border-primary-line bg-primary-soft ps-3 pe-1 text-[13px] text-primary">
              {b}
              <button type="button" aria-label={`برداشتن ${b}`} onClick={() => onChange(value.filter((x) => x !== b))} className="flex size-6 items-center justify-center rounded-full outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Input
          id={id}
          value={text}
          disabled={full}
          placeholder={full ? "جا پره" : "مثل «جدید»"}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
        />
        <Button type="button" variant="secondary" className="h-[50px]" disabled={full || !text.trim()} onClick={add}>
          <Plus aria-hidden="true" />
          افزودن
        </Button>
      </div>
    </div>
  );
}

const blank = (): Promo => ({
  id: `promo-${Date.now()}`,
  partner: "",
  badges: [],
  headline: "",
  body: "",
  cta: "",
  href: "/",
  colors: ["#f2ede1", "#10231a", "#43b883"],
  art: "trophy",
});

export function BannersAdmin() {
  const banners = useAdmin((s) => s.banners);
  const set = useAdmin((s) => s.set);
  const [draft, setDraft] = useState<Promo | null>(null);
  const put = <K extends keyof Promo>(k: K, v: Promo[K]) => setDraft((d) => d && { ...d, [k]: v });
  const ready = !!draft?.headline.trim() && !!draft.cta.trim() && !!draft.href.trim();

  return (
    <AdminPage title="بنرهای اصلی" note="همین‌ها به همین ترتیب بالای صفحهٔ خانه میان."
      action={
        <Button size="lg" onClick={() => setDraft(blank())}>
            <Plus aria-hidden="true" />
            بنر تازه
          </Button>
      }
    >
      {banners.length === 0 && <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted-foreground">هنوز بنری نیست.</p>}
      {/* phones: a divided list */}
      <Card className="overflow-hidden lg:hidden">
        {banners.map((b) => (
          <EditRow key={b.id} title={b.headline} caption={caption(b)} onClick={() => setDraft(b)} />
        ))}
      </Card>
      {/* desktop: the banners themselves, in Home's order, each opening its editor */}
      <ol className="hidden gap-5 lg:grid lg:grid-cols-2 xl:grid-cols-3">
        {banners.map((b, i) => (
          <li key={b.id} className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setDraft(b)}
              aria-label={`ویرایش بنر: ${b.headline}`}
              className="group relative rounded-2xl outline-none transition-transform duration-200 ease-spring hover:-translate-y-0.5 active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              <div inert>
                <PromoBanner promo={b} slot={i} />
              </div>
              <span className="absolute end-3 top-3 rounded-full bg-surface-2/90 px-3 py-1 text-xs font-semibold opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                ویرایش
              </span>
            </button>
            <p className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
              <span className="font-display text-sm font-bold text-foreground">{formatNumber(i + 1)}</span>
              {caption(b)}
            </p>
          </li>
        ))}
      </ol>

      <EditSheet
        open={!!draft}
        isNew={!!draft && !banners.some((b) => b.id === draft.id)}
        noun="بنر"
        missing={ready ? undefined : "تیتر، متن دکمه و لینک لازمه."}
        onClose={() => setDraft(null)}
        onSave={() => (set("banners", upsert(banners, draft!)), setDraft(null))}
        onDelete={() => (set("banners", banners.filter((b) => b.id !== draft!.id)), setDraft(null))}
      >
        {draft && (
          <>
            {/* the real banner, inert: a tap here must not navigate or count as a promo tap */}
            <div inert>
              <PromoBanner promo={{ ...draft, headline: draft.headline || "تیتر بنر", cta: draft.cta || "متن دکمه" }} slot={0} />
            </div>
            <TextField label="تیتر" value={draft.headline} onChange={(v) => put("headline", v)} />
            <TextField label="زیرعنوان (اختیاری)" value={draft.body ?? ""} onChange={(v) => put("body", v)} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="متن دکمه" value={draft.cta} onChange={(v) => put("cta", v)} />
              <TextField label="لینک" value={draft.href} dir="ltr" onChange={(v) => put("href", v)} />
            </div>
            <SwitchField label="لینک بیرونی (توی تب تازه باز میشه)" checked={!!draft.external} onChange={(v) => put("external", v)} />
            <ImageField label="عکس پس‌زمینه (اختیاری)" hint="افقی بهتر میشینه. رنگ زمینه کمی روش میاد تا متن خونده بشه." wide value={draft.background} onChange={(v) => put("background", v)} />
            <ImageField label="تصویر کنار متن" hint="عمودی بهتر میشینه (۲ به ۳)." value={draft.image} onChange={(v) => setDraft((d) => d && { ...d, image: v, ...(v ? {} : { art: "none" as const }) })} />
            {!draft.image && <Chips label="بدون عکس، این طرح بیاد" value={draft.art ?? "trophy"} options={ARTS} onChange={(v) => put("art", v)} />}
            <BadgesField value={draft.badges ?? []} onChange={(v) => put("badges", v)} />
            <p className="-mt-2 text-xs text-muted-foreground">مثل «جدید» یا «جایزهٔ هفته». نه «فقط امروز»: بنر فشار نمیاره.</p>
            <TextField label="نام شریک (اگه تبلیغه)" value={draft.partner ?? ""} onChange={(v) => put("partner", v)} />
            <p className="-mt-2 text-xs text-muted-foreground">با نام شریک، برچسب «تبلیغ» همیشه روی بنر می‌مونه.</p>
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium text-muted-foreground">رنگ‌های بنر</legend>
              <div className="grid grid-cols-3 gap-2">
                {draft.colors.map((c, i) => (
                  <label key={i} className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
                    <input
                      type="color"
                      value={c}
                      onChange={(e) => put("colors", draft.colors.map((x, j) => (j === i ? e.target.value : x)) as Promo["colors"])}
                      className="h-11 w-full cursor-pointer rounded-md border border-line-strong bg-surface"
                    />
                    {COLOR_LABELS[i]}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
      </EditSheet>
    </AdminPage>
  );
}
