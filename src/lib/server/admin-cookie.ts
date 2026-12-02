/** The admin's JWT cookie. Its own file so `src/proxy.ts` can read the name without pulling in `next/headers`. */
export const ADMIN_COOKIE = "lf_admin";
