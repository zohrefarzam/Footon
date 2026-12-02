"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { Pencil, Plus, Upload } from "lucide-react";

import { Coin } from "@/components/footon/coin";
import { ItemSwatch } from "@/components/footon/gamification/club-view";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { upsert, useAdmin, type AdminShopItem } from "@/lib/admin/store";
import { formatCoins } from "@/lib/economy";
import { CATALOG } from "@/lib/gamification/api/mock-shop";
import { formatNumber } from "@/lib/format";
import type { ShopSlot } from "@/lib/gamification/schemas";
import { cn } from "@/lib/utils";
import { AdminPage, Chips, EditSheet, NumberField, Pagination, SwitchField, TextField, useImagePick, usePaged } from "./kit";

const SLOTS: { value: ShopSlot; label: string }[] = [
  { value: "freeze", label: "محافظ زنجیره" },
  { value: "kit", label: "لباس" },
  { value: "stadium", label: "ورزشگاه" },
  { value: "boots", label: "کفش" },
  { value: "frame", label: "قاب" },
];
const SLOT_LABEL = Object.fromEntries(SLOTS.map((s) => [s.value, s.label])) as Record<ShopSlot, string>;
const ORDER = SLOTS.map((s) => s.value);
/** The ready-made designs for a category: every look the catalogue draws for it. */
const presets = (slot: ShopSlot) => CATALOG.filter((c) => c.slot === slot && c.look).map((c) => ({ id: c.id, name: c.name, look: c.look! }));

/** The uploaded picture, else the drawn art for its category. */
function Thumb({ item, className }: { item: AdminShopItem; className?: string }) {
  if (!item.image) return <ItemSwatch slot={item.slot} look={item.look} className={className} />;
  return (
    <span aria-hidden="true" className={cn("relative overflow-hidden bg-surface-2", className)}>
      <Image src={item.image} alt="" fill unoptimized sizes="64px" className="object-cover" />
    </span>
  );
}

/** Item · category · level · price, one row on desktop; phones fold category + level into the caption. */
const COLS = "grid grid-cols-[48px_minmax(0,1fr)_auto_auto] items-center gap-3 lg:grid-cols-[48px_minmax(0,1fr)_140px_90px_120px_96px]";

const TILE =
  "relative aspect-square overflow-hidden rounded-md border-2 outline-none transition-[border-color,transform] duration-200 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60";

/** One grid of choices for the item's picture: the category's drawn designs, then your own upload as the last tile. */
function PicturePicker({ item, onChange }: { item: AdminShopItem; onChange: (v: Pick<AdminShopItem, "look" | "image">) => void }) {
  const id = useId();
  const { pick, error } = useImagePick((image) => onChange({ look: item.look, image }));
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium text-muted-foreground">تصویر کالا</legend>
      <div className="grid grid-cols-4 gap-2">
        {presets(item.slot).map((p) => {
          const on = !item.image && JSON.stringify(p.look) === JSON.stringify(item.look);
          return (
            <button key={p.id} type="button" aria-pressed={on} aria-label={p.name} title={p.name} onClick={() => onChange({ look: p.look, image: undefined })} className={cn(TILE, on ? "border-primary" : "border-transparent hover:border-line-strong")}>
              <ItemSwatch slot={item.slot} look={p.look} className="size-full rounded-none" />
            </button>
          );
        })}
        <label
          htmlFor={id}
          className={cn(
            TILE,
            "flex cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/60",
            item.image ? "border-primary" : "border-dashed border-line-strong bg-dots hover:border-primary-line hover:text-foreground",
          )}
        >
          {item.image ? (
            <>
              <Image src={item.image} alt="" fill unoptimized sizes="96px" className="object-cover" />
              <span className="absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 rounded-full bg-surface-2/90 py-0.5 text-foreground">
                <Upload className="size-3" aria-hidden="true" />
                عوض کن
              </span>
            </>
          ) : (
            <>
              <Upload className="size-4" aria-hidden="true" />
              آپلود عکس
            </>
          )}
          <input id={id} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ""))} />
        </label>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">یه طرح آماده بزن یا عکس خودت را بذار (PNG، JPG یا WebP تا ۲ مگابایت، مربعی بهتره).</p>
      {error && (
        <p role="alert" className="mt-1 text-xs text-loss">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Price({ value }: { value: number }) {
  if (value === 0) return <span className="text-[13px] font-semibold text-muted-foreground">رایگان</span>;
  return (
    <span className="flex items-center gap-1 font-display text-[15px] font-bold text-live">
      {formatCoins(value)}
      <Coin className="size-3.5 text-[7px]" />
    </span>
  );
}

export function ShopAdmin() {
  const shop = useAdmin((s) => s.shop);
  const set = useAdmin((s) => s.set);
  const [filter, setFilter] = useState<ShopSlot | "all">("all");
  const [draft, setDraft] = useState<AdminShopItem | null>(null);
  const put = <K extends keyof AdminShopItem>(k: K, v: AdminShopItem[K]) => setDraft((d) => d && { ...d, [k]: v });

  const items = shop
    .filter((i) => filter === "all" || i.slot === filter)
    .toSorted((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot) || a.level - b.level || a.price - b.price);
  const paged = usePaged(items, 10, filter);
  const filters = [{ value: "all" as const, label: "همه", count: shop.length }, ...SLOTS.map((s) => ({ ...s, count: shop.filter((i) => i.slot === s.value).length }))];

  return (
    <AdminPage
      title="فروشگاه"
      note="قیمت‌ها سکهٔ رایگانه. سطح‌ها را نمیشه خرید."
      action={
        <Button size="lg" onClick={() => {
            const slot = filter === "all" ? "kit" : filter;
            setDraft({ id: `item-${Date.now()}`, slot, look: presets(slot)[0]?.look, name: "", price: 1000, level: 1, enabled: true });
          }}>
          <Plus aria-hidden="true" />
          کالای تازه
        </Button>
      }
    >
      <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)} className="flex flex-col gap-3">
      <TabsList aria-label="دسته" className="lg:mx-0 lg:px-0">
        {filters.map((f) => (
          <TabsTrigger key={f.value} value={f.value} className="group gap-1.5">
            {f.label}
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-3 px-1.5 font-display text-xs text-muted-foreground group-data-[state=active]:bg-primary-soft group-data-[state=active]:text-primary">
              {formatNumber(f.count)}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value={filter}>
      <Card className="overflow-hidden">
        <div aria-hidden="true" className={cn(COLS, "hidden border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground lg:grid")}>
          <span className="col-span-2">کالا</span>
          <span>دسته</span>
          <span>از سطح</span>
          <span className="text-end">قیمت</span>
          <span />
        </div>
        {items.length === 0 && <p className="px-4 py-6 text-center text-sm text-muted-foreground">توی این دسته کالایی نیست.</p>}
        {paged.items.map((i) => (
          <button
            key={i.id}
            type="button"
            onClick={() => setDraft(i)}
            aria-label={`ویرایش ${i.name}`}
            className={cn(
              COLS,
              "group w-full px-4 py-3 text-start outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 [&+&]:border-t [&+&]:border-line",
            )}
          >
            <Thumb item={i} className={cn("size-12 rounded-sm", !i.enabled && "opacity-40 grayscale")} />
            <span className={cn("min-w-0", !i.enabled && "opacity-60")}>
              <span className="block truncate text-[15px] font-semibold">{i.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {!i.enabled ? "خاموش • توی فروشگاه نیست" : <span className="lg:hidden">{SLOT_LABEL[i.slot]} • از سطح {formatNumber(i.level)}</span>}
              </span>
            </span>
            <span className="hidden text-[13px] text-muted-foreground lg:block">{SLOT_LABEL[i.slot]}</span>
            <span className="hidden font-display text-[15px] font-bold lg:block">{formatNumber(i.level)}</span>
            <span className={cn("flex justify-end", !i.enabled && "opacity-60")}>
              <Price value={i.price} />
            </span>
            {/* looks like a button so the row reads as editable; the whole row is the real button */}
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center gap-1.5 justify-self-end rounded-full border border-line-strong bg-surface-3 text-[13px] font-semibold transition-colors group-hover:border-primary-line group-hover:bg-primary-soft group-hover:text-primary lg:h-9 lg:w-auto lg:px-3.5"
            >
              <Pencil className="size-3.5" strokeWidth={2.2} />
              <span className="hidden lg:inline">ویرایش</span>
            </span>
          </button>
        ))}
        <Pagination paged={paged} />
      </Card>
      </TabsContent>
      </Tabs>

      <EditSheet
        open={!!draft}
        isNew={!!draft && !shop.some((i) => i.id === draft.id)}
        noun="کالا"
        missing={draft?.name.trim() ? undefined : "اسم کالا لازمه."}
        onClose={() => setDraft(null)}
        onSave={() => (set("shop", upsert(shop, draft!)), setDraft(null))}
        onDelete={() => (set("shop", shop.filter((i) => i.id !== draft!.id)), setDraft(null))}
      >
        {draft && (
          <>
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
              <Thumb item={draft} className="size-16 shrink-0 rounded-md" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{draft.name || "اسم کالا"}</span>
                <span className="block text-xs text-muted-foreground">
                  {SLOT_LABEL[draft.slot]} • از سطح {formatNumber(draft.level)}
                </span>
              </span>
              <Price value={draft.price} />
            </div>
            <TextField label="اسم" value={draft.name} onChange={(v) => put("name", v)} />
            <Chips label="دسته" value={draft.slot} options={SLOTS} onChange={(slot) => setDraft((d) => d && { ...d, slot, look: presets(slot)[0]?.look })} />
            <PicturePicker item={draft} onChange={(v) => setDraft((d) => d && { ...d, ...v })} />
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="قیمت" suffix="سکه" value={draft.price} onChange={(v) => put("price", v)} />
              <NumberField label="از سطح" value={draft.level} onChange={(v) => put("level", Math.max(1, v))} />
            </div>
            <SwitchField label="توی فروشگاه باشه" checked={draft.enabled} onChange={(v) => put("enabled", v)} />
          </>
        )}
      </EditSheet>
    </AdminPage>
  );
}
