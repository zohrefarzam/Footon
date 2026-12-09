"use client";

import { Check, ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";

import { cn } from "@/lib/utils";

export type Mark = "all" | "on" | "off";
export type FilterOption<T extends string> = { value: T; label: string; mark: Mark };

/** A shape beside the label, so a choice never reads by colour alone: a dash for "all", a filled dot, a ring. */
function MarkGlyph({ mark }: { mark: Mark }) {
  if (mark === "all") return <span aria-hidden="true" className="h-0.5 w-2 rounded-full bg-current" />;
  return <span aria-hidden="true" className={cn("size-2 rounded-full", mark === "on" ? "bg-current" : "border-[1.5px] border-current")} />;
}

/**
 * One dropdown for a list filter: the trigger shows `label` and the current choice, the menu lists the options.
 * The first option is the "no filter" one; any other choice turns the trigger soft-lime so an active filter is visible.
 */
export function FilterMenu<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: FilterOption<T>[]; onChange: (v: T) => void }) {
  const current = options.find((o) => o.value === value) ?? options[0];
  const idle = current.value === options[0].value;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`${label}: ${current.label}`}
        className={cn(
          "group flex h-[50px] shrink-0 items-center gap-2.5 rounded-md border px-4 text-[14px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/60 data-[state=open]:border-primary-line",
          idle ? "border-input bg-surface text-muted-foreground hover:text-foreground" : "border-primary-line bg-primary-soft text-primary",
        )}
      >
        <span className="text-muted-foreground group-data-[state=open]:text-foreground">{label}</span>
        <span className="flex items-center gap-1.5 font-semibold">
          <MarkGlyph mark={current.mark} />
          {current.label}
        </span>
        <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className="z-50 min-w-44 rounded-xl border border-line-raised bg-surface-2 p-1.5 shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={(v) => onChange(v as T)}>
            {options.map((o) => (
              <DropdownMenu.RadioItem
                key={o.value}
                value={o.value}
                className="flex h-10 cursor-pointer items-center gap-2.5 rounded-sm px-3 text-[14px] font-medium outline-none data-[highlighted]:bg-surface-3 data-[state=checked]:text-primary"
              >
                <MarkGlyph mark={o.mark} />
                <span className="flex-1">{o.label}</span>
                <DropdownMenu.ItemIndicator>
                  <Check className="size-4" aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export type Status = "all" | "on" | "off";
const STATUS_OPTIONS: FilterOption<Status>[] = [
  { value: "all", label: "همه", mark: "all" },
  { value: "on", label: "روشن", mark: "on" },
  { value: "off", label: "خاموش", mark: "off" },
];

/** The on / off filter of a list (competitions). */
export const StatusFilter = ({ value, onChange }: { value: Status; onChange: (v: Status) => void }) => (
  <FilterMenu label="وضعیت" value={value} options={STATUS_OPTIONS} onChange={onChange} />
);
