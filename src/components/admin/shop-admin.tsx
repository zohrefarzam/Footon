"use client";

import { useId, useRef, useState } from "react";
import { ChevronRight, Plus, Search, ShoppingBag, X } from "lucide-react";

import { Coin } from "@/components/footon/coin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminErrorText, type AdminShopItem, type ShopFields } from "@/lib/admin/api";
import { SHOP_PAGE_SIZE, useAdminShop, useCreateShopItem, useSaveShopItem, useSignOutOn401, useUploadImage } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatCoins } from "@/lib/economy";
import { formatNumber } from "@/lib/format";
import { ShopSlot } from "@/lib/gamification/schemas";
import { cn } from "@/lib/utils";
import { AdminPage, Chips, ImageField, NumberField, Pagination, SwitchField, TextField } from "./kit";
import { ListSkeleton, LoadError, SaveButton, ServerSheet, useDebounced } from "./remote";
import { StatusFilter, type Status } from "./status-filter";

const SLOTS: { value: ShopSlot; label: string }[] = [
  { value: "freeze", label: "محافظ زنجیره" },
  { value: "kit", label: "لباس" },
  { value: "stadium", label: "ورزشگاه" },
  { value: "boots", label: "کفش" },
  { value: "frame", label: "قاب" },
];
const slotLabel = (slot: string) => SLOTS.find((s) => s.value === slot)?.label ?? slot;
const ACTIVE: Record<Status, boolean | null> = { all: null, on: true, off: false };

/** The item's picture from the backend (`imageUrl`); a bag when it has none or the link is broken. Nothing is drawn from the item's category. */
function Thumb({ item, className }: { item: Pick<AdminShopItem, "imageUrl">; className?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span aria-hidden="true" className={cn("flex items-center justify-center overflow-hidden bg-surface-2", className)}>
      {item.imageUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt="" loading="lazy" onError={() => setBroken(true)} className="size-full object-cover" />
      ) : (
        <ShoppingBag className="size-1/2 text-muted-foreground" />
      )}
    </span>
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

const fieldsOf = (i: AdminShopItem, over: Partial<ShopFields> = {}): ShopFields => ({
  nameEn: i.nameEn,
  nameFa: i.nameFa,
  detailEn: i.detailEn,
  detailFa: i.detailFa,
  look: i.look,
  imageUrl: i.imageUrl,
  price: i.price,
  requiredLevel: i.requiredLevel,
  isActive: i.isActive,
  sortOrder: i.sortOrder,
  ...over,
});

/** Every shop item from the backend: search, on/off filter and paging on the server; the switch takes an item in or out of the shop. */
export function ShopAdmin() {
  const [status, setStatus] = useState<Status>("all");
  const [q, setQ] = useState("");
  const search = useDebounced(q.trim());
  // back to page 1 whenever the filter or the search changes
  const key = `${status}|${search}`;
  const [at, setAt] = useState({ key, page: 1 });
  const page = at.key === key ? at.page : 1;
  const list = useAdminShop({ search, active: ACTIVE[status], page });
  const [editing, setEditing] = useState<AdminShopItem | "new" | null>(null);
  const listTop = useRef<HTMLDivElement>(null);

  const rows = list.data?.items ?? [];
  const total = list.data?.totalCount ?? 0;
  const paged = {
    page,
    pages: Math.max(1, Math.ceil(total / SHOP_PAGE_SIZE)),
    size: SHOP_PAGE_SIZE,
    total,
    items: rows,
    setPage: (p: number) => {
      setAt({ key, page: p });
      listTop.current?.scrollIntoView({ block: "nearest" });
    },
  };

  return (
    <AdminPage
      title="فروشگاه"
      note="قیمت‌ها سکهٔ رایگانه و سطح‌ها را نمیشه خرید. کالا حذف نمیشه؛ خاموشش کن تا از فروشگاه برداشته بشه."
      action={
        <Button size="lg" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          کالای تازه
        </Button>
      }
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم کالا" aria-label="جستجوی کالا" className="ps-10 pe-11" />
          {q && (
            <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQ("")} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <StatusFilter value={status} onChange={setStatus} />
        {list.data && (
          <p className="text-xs text-muted-foreground lg:ms-auto" aria-live="polite">
            <span className="font-display text-[13px] font-bold text-foreground">{formatNumber(total)}</span> کالا
          </p>
        )}
      </div>

      <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
        {list.isPending ? (
          <ListSkeleton rows={10} />
        ) : list.isError && !list.data ? (
          <LoadError error={list.error} onRetry={() => list.refetch()} />
        ) : rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {search ? `کالایی با «${search}» پیدا نشد.` : status === "on" ? "هیچ کالای روشنی نیست." : status === "off" ? "هیچ کالای خاموشی نیست." : "هنوز کالایی نیومده."}
          </p>
        ) : (
          <table aria-busy={list.isFetching} className={cn("w-full border-collapse transition-opacity", list.isPlaceholderData && "opacity-60")}>
            <caption className="sr-only">کالاهای فروشگاه</caption>
            <thead className="bg-surface-2 text-xs font-medium text-muted-foreground max-lg:sr-only">
              <tr className="border-b border-line">
                <th scope="col" className="w-20 px-4 py-2.5 text-start font-medium">تصویر</th>
                <th scope="col" className="px-4 py-2.5 text-start font-medium">کالا</th>
                <th scope="col" className="hidden w-32 px-4 py-2.5 text-start font-medium lg:table-cell">دسته</th>
                <th scope="col" className="hidden w-24 px-4 py-2.5 text-start font-medium lg:table-cell">از سطح</th>
                <th scope="col" className="w-28 px-4 py-2.5 text-start font-medium">قیمت</th>
                <th scope="col" className="hidden w-24 px-4 py-2.5 text-start font-medium lg:table-cell">ترتیب</th>
                <th scope="col" className="w-28 px-4 py-2.5 text-start font-medium lg:w-36">وضعیت</th>
                <th scope="col" className="hidden w-12 px-4 py-2.5 lg:table-cell"><span className="sr-only">ویرایش</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <Row key={i.id} item={i} onEdit={() => setEditing(i)} />
              ))}
            </tbody>
          </table>
        )}
        <Pagination paged={paged} />
      </Card>

      {editing && <ItemSheet key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

/** A table row: the row opens the editor (the name button is the keyboard way in); the switch puts the item in or out of the shop in place. */
function Row({ item: i, onEdit }: { item: AdminShopItem; onEdit: () => void }) {
  const save = useSaveShopItem();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(save.error);
  const toggle = (isActive: boolean) =>
    save.mutate(
      { id: i.id, fields: fieldsOf(i, { isActive }) },
      { onSuccess: () => notify(isActive ? "کالا توی فروشگاه اومد" : "کالا از فروشگاه برداشته شد") },
    );
  const dim = !i.isActive && "opacity-55";
  return (
    <tr onClick={onEdit} className="cursor-pointer border-t border-line transition-colors first:border-t-0 hover:bg-surface-hover">
      <td className="px-4 py-3">
        <Thumb item={i} className={cn("size-12 rounded-sm transition-opacity", dim, !i.isActive && "grayscale")} />
      </td>
      <td className={cn("min-w-0 px-4 py-3 transition-opacity", dim)}>
        <button
          type="button"
          onClick={(e) => (e.stopPropagation(), onEdit())}
          aria-label={`ویرایش ${i.nameFa}`}
          className="block max-w-full truncate rounded-sm text-start text-[15px] font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          {i.nameFa}
        </button>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
          <bdi lang="en" dir="ltr">{i.nameEn}</bdi>
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground lg:hidden">
          {slotLabel(i.slot)} • از سطح {formatNumber(i.requiredLevel)}
        </span>
      </td>
      <td className={cn("hidden px-4 py-3 text-[13px] text-muted-foreground transition-opacity lg:table-cell", dim)}>{slotLabel(i.slot)}</td>
      <td className={cn("hidden px-4 py-3 font-display text-[15px] font-bold transition-opacity lg:table-cell", dim)}>{formatNumber(i.requiredLevel)}</td>
      <td className={cn("px-4 py-3 transition-opacity", dim)}>
        <Price value={i.price} />
      </td>
      <td className={cn("hidden px-4 py-3 font-display text-[15px] font-bold transition-opacity lg:table-cell", dim)}>{formatNumber(i.sortOrder)}</td>
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <span className="flex items-center justify-end gap-2.5 lg:justify-start">
          <Switch checked={i.isActive} disabled={save.isPending} onCheckedChange={toggle} aria-label={`توی فروشگاه بودن ${i.nameFa}`} />
          <span aria-hidden="true" className={cn("hidden w-10 text-xs font-semibold lg:block", i.isActive ? "text-primary" : "text-muted-foreground")}>
            {i.isActive ? "روشن" : "خاموش"}
          </span>
        </span>
      </td>
      <td className="hidden px-4 py-3 lg:table-cell">
        <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
      </td>
    </tr>
  );
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
/** `#abc` → `#aabbcc`, because the native colour picker only takes the long form. */
const longHex = (v: string) => (/^#[0-9a-f]{3}$/i.test(v) ? `#${[...v.slice(1)].map((c) => c + c).join("")}` : v);

/** A colour: the native picker and the hex beside it. Empty is allowed (the item then has no colour design). */
function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const bad = value !== "" && !HEX.test(value);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label}: انتخاب رنگ`}
          value={HEX.test(value) ? longHex(value) : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="size-[50px] shrink-0 cursor-pointer rounded-md border border-line-strong bg-surface p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        />
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value.trim())} dir="ltr" lang="en" placeholder="#43b883" aria-invalid={bad} className="min-w-0 flex-1 text-start font-mono" />
      </div>
    </div>
  );
}

const ID_OK = /^[a-z0-9][a-z0-9_-]{1,63}$/;

/** One item (new when `item` is null). The server answers before it reads as saved; its refusal shows under Save. */
function ItemSheet({ item, onClose }: { item: AdminShopItem | null; onClose: () => void }) {
  const isNew = item === null;
  const [id, setId] = useState("");
  const [slot, setSlot] = useState<ShopSlot>("kit");
  const [nameFa, setNameFa] = useState(item?.nameFa ?? "");
  const [nameEn, setNameEn] = useState(item?.nameEn ?? "");
  const [detailFa, setDetailFa] = useState(item?.detailFa ?? "");
  const [detailEn, setDetailEn] = useState(item?.detailEn ?? "");
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  const [primary, setPrimary] = useState(item?.look?.primary ?? "");
  const [secondary, setSecondary] = useState(item?.look?.secondary ?? "");
  const [price, setPrice] = useState(item?.price ?? 1000);
  const [level, setLevel] = useState(item?.requiredLevel ?? 1);
  const [order, setOrder] = useState(item?.sortOrder ?? 0);
  const [active, setActive] = useState(item?.isActive ?? true);

  const update = useSaveShopItem();
  const create = useCreateShopItem();
  const upload = useUploadImage();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(update.error);
  useSignOutOn401(create.error);
  const op = isNew ? create : update;

  const colorsOk = (primary === "" && secondary === "") || (HEX.test(primary) && HEX.test(secondary));
  const look = primary && secondary && colorsOk ? { primary, secondary } : null;
  const fields: ShopFields = {
    nameFa: nameFa.trim(),
    nameEn: nameEn.trim(),
    detailFa: detailFa.trim() || null,
    detailEn: detailEn.trim() || null,
    look,
    imageUrl: imageUrl.trim() || null,
    price,
    requiredLevel: Math.max(1, level),
    isActive: active,
    sortOrder: order,
  };
  const missing = isNew && !ID_OK.test(id) ? "شناسه را با حرف‌های کوچک انگلیسی، عدد و - بنویس." : !fields.nameFa ? "اسم فارسی لازمه." : !fields.nameEn ? "اسم انگلیسی لازمه." : !colorsOk ? "هر دو رنگ را کامل و مثل #43b883 بنویس، یا هر دو را خالی بذار." : fields.imageUrl && !/^(https?:\/\/|\/)/i.test(fields.imageUrl) ? "لینک عکس با / یا https:// شروع میشه." : null;

  const save = () => {
    const done = { onSuccess: () => (notify(isNew ? "کالا ساخته شد" : "کالا ذخیره شد"), onClose()) };
    if (isNew) create.mutate({ ...fields, id, slot }, done);
    else update.mutate({ id: item.id, fields }, done);
  };

  return (
    <ServerSheet
      open
      title={isNew ? "کالای تازه" : `ویرایش ${item.nameFa}`}
      description={isNew ? undefined : `${slotLabel(item.slot)} • ${item.id}`}
      onClose={onClose}
      error={op.isError ? adminErrorText(op.error) : null}
      footer={
        <SaveButton busy={op.isPending} disabled={!!missing} onClick={save}>
          {isNew ? "ساخت" : "ذخیره"}
        </SaveButton>
      }
    >
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
        <Thumb item={{ imageUrl: imageUrl.trim() || null }} className="size-16 shrink-0 rounded-md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{nameFa || "اسم کالا"}</span>
          <span className="block text-xs text-muted-foreground">
            {slotLabel(isNew ? slot : item.slot)} • از سطح {formatNumber(Math.max(1, level))}
          </span>
        </span>
        <Price value={price} />
      </div>

      {/* the id and the category are fixed once the item exists: the server's edit doesn't take them */}
      {isNew && (
        <>
          <TextField label="شناسه (یه بار نوشته میشه و عوض نمیشه)" value={id} onChange={(v) => setId(v.trim().toLowerCase())} dir="ltr" />
          <Chips label="دسته" value={slot} options={SLOTS} onChange={setSlot} />
        </>
      )}
      <TextField label="اسم فارسی" value={nameFa} onChange={setNameFa} />
      <TextField label="اسم انگلیسی" value={nameEn} onChange={setNameEn} dir="ltr" />
      <TextField label="توضیح فارسی (اختیاری)" value={detailFa} onChange={setDetailFa} />
      <TextField label="توضیح انگلیسی (اختیاری)" value={detailEn} onChange={setDetailEn} dir="ltr" />

      <fieldset className="flex flex-col gap-3 border-t border-line pt-3.5">
        <legend className="sr-only">ظاهر کالا</legend>
        {/* shortcut: the backend only has a banner upload (`banners/images`); it returns a plain link, so the shop reuses it until a shop one exists */}
        <ImageField label="عکس کالا (اختیاری)" hint="مربعی بهتر میشینه." value={imageUrl || undefined} onChange={(v) => setImageUrl(v ?? "")} upload={upload.mutateAsync} />
        <TextField label="یا لینک عکس" value={imageUrl} onChange={(v) => setImageUrl(v.trim())} dir="ltr" />
        <div className="grid grid-cols-2 gap-2">
          <ColorField label="رنگ اصلی" value={primary} onChange={setPrimary} />
          <ColorField label="رنگ دوم" value={secondary} onChange={setSecondary} />
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-2 border-t border-line pt-3.5">
        <NumberField label="قیمت" suffix="سکه" value={price} onChange={setPrice} />
        <NumberField label="از سطح" value={level} onChange={(v) => setLevel(Math.max(1, v))} />
        <NumberField label="ترتیب" value={order} onChange={setOrder} className="col-span-2" />
      </div>
      <SwitchField label="توی فروشگاه باشه" checked={active} onChange={setActive} />
      {missing && <p className="text-xs text-muted-foreground">{missing}</p>}
    </ServerSheet>
  );
}
