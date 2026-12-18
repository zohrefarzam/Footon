"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { hubStatus, subscribe } from "./match-hub";

/** Whether the live hub is pushing right now: polling slows to a fallback while it is. */
export const useHubConnected = () => useSyncExternalStore(hubStatus.subscribe, hubStatus.get, hubStatus.getServer);

/**
 * Live updates for a match (its question, your tally) and, with `challengeId`, that challenge's chat.
 * Any push refetches them over REST at once; the queries keep a slow poll in case a push is missed.
 */
export function useLiveSocket(matchId: string | undefined, challengeId?: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!matchId) return;
    const refresh = () => {
      void qc.invalidateQueries({ queryKey: ["live", "question", matchId] });
      void qc.invalidateQueries({ queryKey: ["live", "me", matchId] });
    };
    return subscribe({ kind: "match", id: matchId }, refresh);
  }, [qc, matchId]);
  useEffect(() => {
    if (!challengeId || !matchId) return;
    const refresh = () => {
      void qc.invalidateQueries({ queryKey: ["challenges", "messages", challengeId] });
      void qc.invalidateQueries({ queryKey: ["live", "question", matchId] });
    };
    return subscribe({ kind: "challenge", id: challengeId }, refresh);
  }, [qc, matchId, challengeId]);
}
