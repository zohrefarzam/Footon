"use client";

import { Check, ChevronDown, UserRoundPlus } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";

import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Friend } from "./friend-list";

const nameOf = (f: Friend) => f.name?.trim() || f.username;

/**
 * Pick friends to invite to a new challenge: one dropdown row, a checklist
 * inside. Selection is optional and multi-select; the trigger shows who's picked.
 */
export function FriendPicker({
  friends,
  selected,
  onChange,
  loading = false,
  error = false,
  onRetry,
  disabled = false,
}: {
  friends: Friend[];
  selected: string[];
  onChange: (ids: string[]) => void;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  disabled?: boolean;
}) {
  const picked = new Set(selected);
  const chosen = friends.filter((f) => picked.has(f.id));
  const toggle = (id: string) => onChange(picked.has(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const summary =
    loading
      ? "دوستانت را می‌آریم…"
      : chosen.length === 0
        ? "دوستات را انتخاب کن"
        : chosen.length === 1
          ? nameOf(chosen[0])
          : `${nameOf(chosen[0])} و ${formatNumber(chosen.length - 1)} نفر دیگه`;

  return (
    <div className="flex flex-col gap-2">
      <span id="challenge-friends-label" className="text-[13px] font-medium text-muted-foreground">
        با کی کل‌کل کنی؟
      </span>
      <PopoverPrimitive.Root>
        <PopoverPrimitive.Trigger asChild>
          <button
            type="button"
            disabled={disabled || loading}
            aria-labelledby="challenge-friends-label challenge-friends-value"
            className={cn(
              "group flex h-[50px] w-full items-center gap-2.5 rounded-md border bg-surface px-3.5 text-start text-[15px] font-medium outline-none transition-[border-color,box-shadow,background-color] duration-150 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:opacity-50 data-[state=open]:border-ring data-[state=open]:ring-[3px] data-[state=open]:ring-ring/30",
              selected.length > 0 ? "border-primary-line" : "border-input",
            )}
          >
            <UserRoundPlus className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
            <span id="challenge-friends-value" className={cn("min-w-0 flex-1 truncate", selected.length === 0 && "text-subtle")}>
              {summary}
            </span>
            {chosen.length > 0 && (
              <span className="flex shrink-0" aria-hidden="true">
                {chosen.slice(0, 3).map((f, i) => (
                  <span
                    key={f.id}
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full bg-primary-soft font-display text-[11px] font-bold text-primary ring-2 ring-surface",
                      i > 0 && "-ms-1.5",
                    )}
                  >
                    {nameOf(f).slice(0, 1).toUpperCase()}
                  </span>
                ))}
              </span>
            )}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180" aria-hidden="true" />
          </button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            collisionPadding={16}
            className="z-50 max-h-[min(20rem,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] overflow-y-auto rounded-xl border border-line-strong bg-surface-2 p-1.5 shadow-[0_20px_48px_-16px_rgb(0_0_0/0.95)] outline-none animate-in-up"
          >
            {loading ? (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">دوستانت را می‌آریم…</p>
            ) : error ? (
              <div className="flex flex-col items-center gap-2 px-3 py-4 text-center">
                <p className="text-sm text-muted-foreground">الان نمی‌تونیم دوستانت را بیاریم.</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-foreground outline-none transition-colors duration-150 hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60 active:scale-95 ease-spring"
                  >
                    دوباره امتحان کن
                  </button>
                )}
              </div>
            ) : friends.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm leading-relaxed text-muted-foreground">هنوز دوستی نداری. از پروفایل دوستات را اضافه کن.</p>
            ) : (
              <div role="group" aria-label="دوستانت">
                {friends.map((f) => {
                  const on = picked.has(f.id);
                  const name = nameOf(f);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(f.id)}
                      className={cn(
                        "flex min-h-[52px] w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start outline-none transition-colors duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/60 active:scale-[0.99] ease-spring [&+&]:border-t [&+&]:border-line",
                        on ? "bg-primary-soft" : "hover:bg-surface-hover",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold",
                          on ? "bg-primary text-primary-foreground" : "bg-surface-3 text-foreground",
                        )}
                      >
                        {name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-[15px] font-semibold", on && "text-primary")}>{name}</span>
                        {name !== f.username && (
                          <bdi lang="en" dir="ltr" className="block truncate text-xs text-muted-foreground">
                            @{f.username}
                          </bdi>
                        )}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-150",
                          on ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
                        )}
                      >
                        {on && <Check className="size-3" strokeWidth={3.5} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {selected.length > 0
          ? `${formatNumber(selected.length)} نفر انتخاب شد؛ بعد از ساختن چالش دعوتشون می‌کنی.`
          : "اختیاریه؛ بعد از ساختن چالش هم می‌تونی دعوت کنی."}
      </p>
    </div>
  );
}
