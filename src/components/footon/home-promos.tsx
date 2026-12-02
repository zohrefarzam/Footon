"use client";

import { useAdmin } from "@/lib/admin/store";
import { PromoCarousel } from "./promo-banner";

/**
 * Home's banners as the admin panel left them.
 * shortcut: reads the in-memory admin store, so edits show only in the same tab until a reload; read the banners endpoint once the backend has one.
 */
export function HomePromos() {
  const banners = useAdmin((s) => s.banners);
  return <PromoCarousel promos={banners} />;
}
