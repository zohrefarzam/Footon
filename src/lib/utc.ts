import { z } from "zod";

/**
 * The backend's `...Utc` times sometimes come without a zone ("2026-12-18T16:00:00"). They are UTC either way,
 * but `new Date()` reads a zoneless time as local, so a 16:00 UTC kickoff showed as 16:00 in Tehran (and its
 * countdown thought it had started). Every `...Utc` field is parsed through `UtcString`, which adds the `Z`.
 */
export const toUtcISO = (s: string) => (/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`);

export const UtcString = z.string().transform(toUtcISO);
