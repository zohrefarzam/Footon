"use client";

import { useEffect, useState } from "react";

import { Tabs } from "@/components/ui/tabs";

/**
 * Underline `Tabs` that open on the tab named in the URL hash (`/me#performance`),
 * read after mount so the server render stays on the default (as `MatchCentre` does).
 */
export function HashTabs({ defaultValue, values, ...props }: Omit<React.ComponentProps<typeof Tabs>, "value" | "onValueChange"> & { defaultValue: string; values: string[] }) {
  const [tab, setTab] = useState(defaultValue);
  const key = values.join(" ");

  useEffect(() => {
    const open = () => {
      const v = window.location.hash.slice(1);
      if (key.split(" ").includes(v)) setTab(v);
    };
    const raf = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", open);
    };
  }, [key]);

  return <Tabs value={tab} onValueChange={setTab} {...props} />;
}
