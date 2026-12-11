"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { getJson } from "@/lib/api/get";
import type { Promo } from "@/lib/mock-data";

const Banners = z.array(
  z.object({
    id: z.string(),
    partner: z.string().nullish(),
    badges: z.array(z.string()),
    headline: z.string(),
    body: z.string().nullish(),
    cta: z.string(),
    href: z.string(),
    isExternal: z.boolean(),
    colors: z.array(z.string()),
    image: z.string().nullish(),
    sortOrder: z.coerce.number(),
    isActive: z.boolean(),
  }),
);

/** The published banners (`/api/admin/public/banners` (open to players, no admin cookie)) as Home's `Promo`s; one without its three colours is skipped. */
export const usePromos = () =>
  useQuery({
    queryKey: ["promos"],
    staleTime: 60_000,
    queryFn: async (): Promise<Promo[]> =>
      (await getJson("admin/public/banners", Banners))
        .filter((b) => b.isActive && b.colors.length >= 3)
        .toSorted((a, b) => a.sortOrder - b.sortOrder)
        .map((b) => ({
          id: b.id,
          partner: b.partner || undefined,
          badges: b.badges.slice(0, 2),
          headline: b.headline,
          body: b.body || undefined,
          cta: b.cta,
          href: b.href,
          external: b.isExternal,
          colors: [b.colors[0], b.colors[1], b.colors[2]],
          background: b.image || undefined,
          art: "none",
        })),
  });
