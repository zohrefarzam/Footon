"use client";

import { usePromos } from "@/lib/promos";
import { PromoCarousel } from "./promo-banner";

/** Home's banners from the backend; nothing while loading, on an error, or when none are published. */
export function HomePromos() {
  const { data } = usePromos();
  return data?.length ? <PromoCarousel promos={data} /> : null;
}
