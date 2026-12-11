"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import { MAX_BADGES, PromoBanner } from "@/components/footon/promo-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminErrorText, type AdminBanner, type BannerFields } from "@/lib/admin/api";
import { useAdminBanners, useCreateBanner, useDeleteBanner, useReorderBanners, useSaveBanner, useSignOutOn401, useUploadImage } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber } from "@/lib/format";
import type { Promo } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { AdminPage, EditRow, ImageField, SwitchField, TextField } from "./kit";
import { ListSkeleton, LoadError, SaveButton, ServerSheet } from "./remote";

const COLOR_LABELS = ["زمینه", "متن", "برچسب و نوار"];
const caption = (b: Pick<AdminBanner, "partner" | "badges" | "isActive">) => [b.partner ? `تبلیغ ${b.partner}` : "بنر خود اپ", ...b.badges, ...(b.isActive ? [] : ["خاموش"])].join(" • ");
const DEFAULT_COLORS = ["#f2ede1", "#10231a", "#43b883"];
/** With a photo behind it the banner is dark ground, light text and the brand green: no colours to pick. */
const IMAGE_COLORS = ["#06140f", "#f3f8f4", "#43b883"];
const HEX = /^#[0-9a-f]{6}$/i;
const LINK_OK = /^(https?:\/\/|\/)/i;

/** Home's banner for a banner's fields: the same component Home draws, so the preview is what players get. */
const toPromo = (id: string, f: BannerFields): Promo => ({
  id,
  partner: f.partner || undefined,
  badges: f.badges,
  headline: f.headline || "تیتر بنر",
  body: f.body || undefined,
  cta: f.cta || "متن دکمه",
  href: f.href,
  external: f.isExternal,
  colors: [f.colors[0], f.colors[1], f.colors[2]],
  background: f.image || undefined,
  art: "none",
});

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
              <button
                type="button"
                aria-label={`برداشتن ${b}`}
                onClick={() => onChange(value.filter((x) => x !== b))}
                className="flex size-6 items-center justify-center rounded-full outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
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

/** Every banner from the backend, in Home's order. A banner that is off stays here and leaves Home. */
export function BannersAdmin() {
  const list = useAdminBanners();
  const [editing, setEditing] = useState<AdminBanner | "new" | null>(null);
  const banners = list.data ?? [];

  return (
    <AdminPage
      title="بنرهای اصلی"
      note="همین‌ها به همین ترتیب بالای صفحهٔ خانه میان. بنر خاموش از خانه برداشته میشه."
      action={
        <Button size="lg" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          بنر تازه
        </Button>
      }
    >
      {list.isPending ? (
        <Card className="overflow-hidden">
          <ListSkeleton rows={4} />
        </Card>
      ) : list.isError ? (
        <Card className="overflow-hidden">
          <LoadError error={list.error} onRetry={() => list.refetch()} />
        </Card>
      ) : banners.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted-foreground">هنوز بنری نیست.</p>
      ) : (
        <>
          {/* phones: a divided list */}
          <Card className="overflow-hidden lg:hidden">
            {banners.map((b) => (
              <EditRow key={b.id} title={b.headline} caption={caption(b)} muted={!b.isActive} onClick={() => setEditing(b)} />
            ))}
          </Card>
          {/* desktop: the banners themselves, in Home's order, each opening its editor */}
          <ol className="hidden gap-5 lg:grid lg:grid-cols-2 xl:grid-cols-3">
            {banners.map((b, i) => (
              <li key={b.id} className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(b)}
                  aria-label={`ویرایش بنر: ${b.headline}`}
                  className="group relative rounded-2xl outline-none transition-transform duration-200 ease-spring hover:-translate-y-0.5 active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/60"
                >
                  <div inert className={cn("transition-opacity", !b.isActive && "opacity-50 grayscale")}>
                    <PromoBanner promo={toPromo(b.id, b)} slot={i} />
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
        </>
      )}

      {editing && <BannerSheet key={editing === "new" ? "new" : editing.id} banner={editing === "new" ? null : editing} ids={banners.map((b) => b.id)} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

/** One banner (new when `banner` is null). The server answers before it reads as saved; its refusal shows under the buttons. */
function BannerSheet({ banner, ids, onClose }: { banner: AdminBanner | null; ids: string[]; onClose: () => void }) {
  const isNew = banner === null;
  const [f, setF] = useState<BannerFields>(() => ({
    partner: banner?.partner ?? null,
    badges: banner?.badges ?? [],
    headline: banner?.headline ?? "",
    body: banner?.body ?? null,
    cta: banner?.cta ?? "",
    href: banner?.href ?? "/",
    isExternal: banner?.isExternal ?? false,
    colors: [0, 1, 2].map((i) => (HEX.test(banner?.colors[i] ?? "") ? banner!.colors[i] : DEFAULT_COLORS[i])),
    image: banner?.image ?? null,
    isActive: banner?.isActive ?? true,
  }));
  const put = <K extends keyof BannerFields>(k: K, v: BannerFields[K]) => setF((d) => ({ ...d, [k]: v }));
  const [sure, setSure] = useState(false);

  const create = useCreateBanner();
  const update = useSaveBanner();
  const remove = useDeleteBanner();
  const reorder = useReorderBanners();
  const upload = useUploadImage();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(create.error);
  useSignOutOn401(update.error);
  useSignOutOn401(remove.error);
  useSignOutOn401(reorder.error);
  const op = [create, update, remove, reorder].find((m) => m.isError);

  const clean: BannerFields = {
    ...f,
    colors: f.image?.trim() ? IMAGE_COLORS : f.colors,
    headline: f.headline.trim(),
    cta: f.cta.trim(),
    href: f.href.trim(),
    partner: f.partner?.trim() || null,
    body: f.body?.trim() || null,
    image: f.image?.trim() || null,
  };
  const missing =
    !clean.headline || !clean.cta || !clean.href
      ? "تیتر، متن دکمه و لینک لازمه."
      : !LINK_OK.test(clean.href)
        ? "لینک با / یا https:// شروع میشه."
        : clean.image && !LINK_OK.test(clean.image)
          ? "لینک عکس با / یا https:// شروع میشه."
          : null;

  const done = (text: string) => ({
    onSuccess: () => (notify(text), onClose()),
  });
  const save = () => (isNew ? create.mutate(clean, done("بنر ساخته شد")) : update.mutate({ id: banner.id, fields: clean }, done("بنر ذخیره شد")));

  const at = banner ? ids.indexOf(banner.id) : -1;
  const move = (by: -1 | 1) => {
    const next = [...ids];
    [next[at], next[at + by]] = [next[at + by], next[at]];
    reorder.mutate(next, { onSuccess: () => notify("ترتیب عوض شد") });
  };
  const busy = create.isPending || update.isPending || remove.isPending;

  return (
    <ServerSheet
      open
      title={isNew ? "بنر تازه" : "ویرایش بنر"}
      onClose={onClose}
      error={op ? adminErrorText(op.error) : null}
      footer={
        <>
          <SaveButton busy={create.isPending || update.isPending} disabled={!!missing || remove.isPending} onClick={save}>
            {isNew ? "ساخت" : "ذخیره"}
          </SaveButton>
          {!isNew && (
            <Button variant="destructive" disabled={busy} onClick={() => (sure ? remove.mutate(banner.id, done("بنر حذف شد")) : setSure(true))}>
              {sure ? "مطمئنی؟ حذف کن" : "حذف"}
            </Button>
          )}
        </>
      }
    >
      {/* the real banner, inert: a tap here must not navigate or count as a promo tap */}
      <div inert>
        <PromoBanner promo={toPromo(banner?.id ?? "new", clean)} slot={0} />
      </div>
      {!isNew && (
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-medium text-muted-foreground">
            جای بنر توی خانه: {formatNumber(at + 1)} از {formatNumber(ids.length)}
          </span>
          <span className="ms-auto flex gap-2">
            <Button type="button" size="sm" variant="secondary" disabled={at <= 0 || reorder.isPending} onClick={() => move(-1)}>
              <ArrowUp aria-hidden="true" />
              جلوتر
            </Button>
            <Button type="button" size="sm" variant="secondary" disabled={at < 0 || at >= ids.length - 1 || reorder.isPending} onClick={() => move(1)}>
              <ArrowDown aria-hidden="true" />
              عقب‌تر
            </Button>
          </span>
        </div>
      )}
      <TextField label="تیتر" value={f.headline} onChange={(v) => put("headline", v)} />
      <TextField label="زیرعنوان (اختیاری)" value={f.body ?? ""} onChange={(v) => put("body", v)} />
      <div className="grid grid-cols-2 gap-3">
        <TextField label="متن دکمه" value={f.cta} onChange={(v) => put("cta", v)} />
        <TextField label="لینک" value={f.href} dir="ltr" onChange={(v) => put("href", v)} />
      </div>
      <SwitchField label="لینک بیرونی (توی تب تازه باز میشه)" checked={f.isExternal} onChange={(v) => put("isExternal", v)} />
      <ImageField label="عکس پس‌زمینهٔ بنر (اختیاری)" hint="افقی بهتر میشینه. یه لایهٔ تیره خودکار روش میاد تا متن خونده بشه." wide value={f.image ?? undefined} onChange={(v) => put("image", v ?? null)} upload={upload.mutateAsync} />
      <TextField label="یا لینک عکس پس‌زمینه" value={f.image ?? ""} dir="ltr" onChange={(v) => put("image", v.trim() || null)} />
      <BadgesField value={f.badges} onChange={(v) => put("badges", v)} />
      <p className="-mt-2 text-xs text-muted-foreground">مثل «جدید» یا «جایزهٔ هفته». نه «فقط امروز»: بنر فشار نمیاره.</p>
      <TextField label="نام شریک (اگه تبلیغه)" value={f.partner ?? ""} onChange={(v) => put("partner", v)} />
      <p className="-mt-2 text-xs text-muted-foreground">با نام شریک، برچسب «تبلیغ» همیشه روی بنر می‌مونه.</p>
      {clean.image ? (
        <p className="text-xs text-muted-foreground">با عکس پس‌زمینه، رنگ‌ها خودکار میشن: لایهٔ تیره روی عکس و متن روشن.</p>
      ) : (
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-muted-foreground">رنگ‌های بنر</legend>
          <div className="grid grid-cols-3 gap-2">
            {f.colors.map((c, i) => (
              <label key={i} className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="color"
                  value={c}
                  onChange={(e) =>
                    put(
                      "colors",
                      f.colors.map((x, j) => (j === i ? e.target.value : x)),
                    )
                  }
                  className="h-11 w-full cursor-pointer rounded-md border border-line-strong bg-surface"
                />
                {COLOR_LABELS[i]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <SwitchField label="روی خانه باشه" checked={f.isActive} onChange={(v) => put("isActive", v)} />
    </ServerSheet>
  );
}
