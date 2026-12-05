"use client";

import { PageLoader } from "./page-loader";
import { useState, useSyncExternalStore } from "react";

import { dateKey } from "@/lib/football/fixtures";
import { useFixtureDays } from "@/lib/football/queries";
import { MatchDays } from "./match-days";

const noop = () => () => {};

/**
 * The Live tab on real fixtures: today is the viewer's own date (null on the
 * server, so server and client agree). Only today is fetched up front; each
 * day tab asks the API for its own `date` the first time it is opened.
 */
export function LiveDays() {
  const today = useSyncExternalStore(noop, () => dateKey(new Date()), () => null);
  const [visited, setVisited] = useState([0]);
  const { matches, liveLoading, error, dayStates } = useFixtureDays(today, visited);

  if (error) return <p className="text-center text-sm text-muted-foreground">الان نمی‌تونیم بازی‌ها را بیاریم. چند لحظهٔ دیگه دوباره بیا.</p>;
  if (liveLoading || !today) return <PageLoader />;
  return (
    <MatchDays
      matches={matches}
      today={today}
      onDayChange={(d) => setVisited((v) => (v.includes(d) ? v : [...v, d]))}
      dayState={(d) => dayStates.find((s) => s.offset === d)}
    />
  );
}
