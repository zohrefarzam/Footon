"use client";

import { useState } from "react";
import { KeyRound, Plus, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { adminErrorText, type AdminAccount } from "@/lib/admin/api";
import { useAdminMe, useAdmins, useCreateAdmin, useSignOutOn401, useUpdateAdmin } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, SwitchField, TextField } from "./kit";
import { ListSkeleton, LoadError, OneTimePassword, SaveButton, ServerSheet } from "./remote";

const day = new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" });
export const formatAdminDate = (iso: string) => day.format(new Date(iso));

/** Admin accounts on the backend: who can sign in, with which permissions; new ones get a one-time password. */
export function AdminsAdmin() {
  const admins = useAdmins();
  const me = useAdminMe();
  const [open, setOpen] = useState<AdminAccount | "new" | null>(null);
  const list = admins.data ?? [];
  // the backend doesn't list its permissions, so offer the ones already in use
  const known = [...new Set([...(me.data?.permissions ?? []), ...list.flatMap((a) => a.permissions)])].sort();

  const add = (
    <Button onClick={() => setOpen("new")} disabled={!admins.isSuccess} className="w-full lg:w-auto">
      <Plus aria-hidden="true" />
      ادمین تازه
    </Button>
  );

  return (
    <AdminPage title="ادمین‌ها" note="کی می‌تونه وارد پنل بشه و به چه بخش‌هایی دسترسی داره." action={add}>
      <Card className="overflow-hidden">
        <div aria-hidden="true" className="border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground">
          ادمین{admins.isSuccess && <> • {formatNumber(list.length)}</>}
        </div>
        {admins.isPending ? (
          <ListSkeleton rows={4} />
        ) : admins.isError ? (
          <LoadError error={admins.error} onRetry={() => admins.refetch()} />
        ) : (
          <ul>
            {list.map((a) => (
              <li key={a.id} className="[&+&]:border-t [&+&]:border-line">
                <button
                  type="button"
                  onClick={() => setOpen(a)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-start outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60"
                >
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-muted-foreground", a.id === me.data?.id && "bg-primary-soft text-primary")} aria-hidden="true">
                    <UserRound className="size-4" />
                  </span>
                  <span className={cn("min-w-0 flex-1", !a.isActive && "opacity-60")}>
                    <span className="flex items-center gap-2">
                      <bdi lang="en" dir="ltr" className="truncate font-mono text-[15px] font-semibold">
                        {a.username}
                      </bdi>
                      {a.id === me.data?.id && <span className="text-xs text-primary">خودت</span>}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {a.permissions.length ? (
                        a.permissions.map((p) => <PermissionChip key={p} name={p} />)
                      ) : (
                        <span className="text-xs text-muted-foreground">بدون دسترسی</span>
                      )}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground">
                    {a.isActive ? <span>فعال</span> : <span className="rounded-full border border-line-strong px-2 py-0.5">غیرفعال</span>}
                    {a.mustChangePassword && (
                      <span className="flex items-center gap-1">
                        <KeyRound className="size-3" aria-hidden="true" />
                        رمز موقت
                      </span>
                    )}
                    <span className="hidden lg:block">{formatAdminDate(a.createdAtUtc)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {open === "new" && <CreateSheet known={known} onClose={() => setOpen(null)} />}
      {open && open !== "new" && <EditSheet key={open.id} admin={open} self={open.id === me.data?.id} known={known} onClose={() => setOpen(null)} />}
    </AdminPage>
  );
}

function PermissionChip({ name }: { name: string }) {
  return (
    <bdi lang="en" dir="ltr" className="rounded-full bg-surface-3 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
      {name}
    </bdi>
  );
}

/** Pick from the permissions in use, or type a new one. */
function PermissionsField({ value, known, onChange }: { value: string[]; known: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const options = [...new Set([...known, ...value])].sort();
  const toggle = (p: string) => onChange(value.includes(p) ? value.filter((x) => x !== p) : [...value, p]);
  const addDraft = () => {
    const p = draft.trim();
    if (p && !value.includes(p)) onChange([...value, p]);
    setDraft("");
  };
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-[13px] font-medium text-muted-foreground">دسترسی‌ها</legend>
      {options.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {options.map((p) => (
            <Button key={p} type="button" size="sm" variant={value.includes(p) ? "soft" : "secondary"} aria-pressed={value.includes(p)} className="rounded-full font-mono" onClick={() => toggle(p)}>
              <bdi lang="en" dir="ltr">
                {p}
              </bdi>
            </Button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          dir="ltr"
          aria-label="دسترسی تازه"
          placeholder="permission"
          className="font-mono"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addDraft();
            }
          }}
        />
        <Button type="button" variant="secondary" disabled={!draft.trim()} onClick={addDraft}>
          افزودن
        </Button>
      </div>
    </fieldset>
  );
}

function CreateSheet({ known, onClose }: { known: string[]; onClose: () => void }) {
  const [username, setUsername] = useState("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const create = useCreateAdmin();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(create.error);
  const made = create.data;

  return (
    <ServerSheet
      open
      title="ادمین تازه"
      description={made ? undefined : "سرور یه رمز موقت می‌سازه که بار اول باید عوض بشه."}
      onClose={onClose}
      error={create.isError ? adminErrorText(create.error) : null}
      footer={
        made ? (
          <Button className="flex-1" onClick={onClose}>
            تموم
          </Button>
        ) : (
          <SaveButton
            busy={create.isPending}
            disabled={!username.trim()}
            onClick={() => create.mutate({ username: username.trim(), permissions }, { onSuccess: () => notify("ادمین ساخته شد") })}
          >
            بساز
          </SaveButton>
        )
      }
    >
      {made ? (
        <OneTimePassword username={made.username} password={made.password} />
      ) : (
        <>
          <TextField label="نام کاربری" value={username} onChange={setUsername} dir="ltr" />
          <PermissionsField value={permissions} known={known} onChange={setPermissions} />
        </>
      )}
    </ServerSheet>
  );
}

function EditSheet({ admin, self, known, onClose }: { admin: AdminAccount; self: boolean; known: string[]; onClose: () => void }) {
  const [permissions, setPermissions] = useState(admin.permissions);
  const [active, setActive] = useState(admin.isActive);
  const update = useUpdateAdmin();
  const reset = useUpdateAdmin();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(update.error ?? reset.error);
  const samePerms = permissions.length === admin.permissions.length && permissions.every((p) => admin.permissions.includes(p));
  const changed = !samePerms || active !== admin.isActive;
  const fresh = reset.data?.password;
  const error = update.error ?? reset.error;

  return (
    <ServerSheet
      open
      title={`ویرایش ${admin.username}`}
      description={`از ${formatAdminDate(admin.createdAtUtc)}`}
      onClose={onClose}
      error={error ? adminErrorText(error) : null}
      footer={
        <SaveButton
          busy={update.isPending}
          disabled={!changed || reset.isPending}
          onClick={() =>
            update.mutate(
              { id: admin.id, permissions: samePerms ? null : permissions, isActive: active === admin.isActive ? null : active, resetPassword: null },
              {
                onSuccess: () => {
                  notify("ذخیره شد");
                  onClose();
                },
              },
            )
          }
        >
          ذخیره
        </SaveButton>
      }
    >
      <PermissionsField value={permissions} known={known} onChange={setPermissions} />
      {/* switching yourself off would lock you out mid-session */}
      {!self && <SwitchField label="فعال" checked={active} onChange={setActive} />}
      <div className="flex flex-col gap-2 border-t border-line pt-3.5">
        {self ? (
          <p className="text-[13px] text-muted-foreground">رمز خودت را از «عوض کردن رمز» عوض کن.</p>
        ) : fresh ? (
          <OneTimePassword username={admin.username} password={fresh} />
        ) : (
          <>
            <p className="text-[13px] text-muted-foreground">رمز فعلی‌اش از کار میفته و یه رمز موقت تازه ساخته میشه.</p>
            <Button
              type="button"
              variant="secondary"
              disabled={reset.isPending || update.isPending}
              onClick={() => reset.mutate({ id: admin.id, permissions: null, isActive: null, resetPassword: true }, { onSuccess: () => notify("رمز تازه ساخته شد") })}
            >
              <KeyRound aria-hidden="true" />
              {reset.isPending ? "صبر کن…" : "ساختن رمز تازه"}
            </Button>
          </>
        )}
      </div>
    </ServerSheet>
  );
}
