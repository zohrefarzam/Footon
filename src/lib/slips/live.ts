"use client";

/**
 * The live question and your live stats from the predictions service
 * (`/live/{matchId}/questions/current`, `.../answer`, `/live/{matchId}/me`).
 * The answer also goes to the gamification server for XP and streak, through
 * the existing outbox (see `QuestionCard`'s `reward`).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { UtcString } from "@/lib/utc";

import { getJson } from "@/lib/api/get";
import { useHubConnected } from "@/lib/realtime/use-live-socket";
import { ApiError } from "@/lib/gamification/api/client";
import { formatNumber } from "@/lib/format";
import type { LiveQuestion } from "@/components/footon/question-card";

const n = z.coerce.number();

const Question = z.object({
  questionId: z.string(),
  index: n,
  total: n,
  text: z.string(),
  deadlineMinute: n,
  closesAtUtc: UtcString,
  open: z.boolean(),
  status: z.string(),
  myAnswer: z.string().nullish(),
  correctAnswer: z.string().nullish(),
  myOutcome: z.string().nullish(),
  yesShare: n,
});

const EVENTS: Record<string, string> = {
  corner: "کرنر",
  card: "کارت",
  "yellow card": "کارت زرد",
  "red card": "کارت قرمز",
  goal: "گل",
  penalty: "پنالتی",
  foul: "خطا",
  offside: "آفساید",
  substitution: "تعویض",
  "shot on target": "شوت در چارچوب",
};

/** The backend writes questions in English ("Card before 17'?"); the ones we know read in Persian, any other stays as it came. */
export const faQuestion = (text: string) => {
  const m = /^(.+?)\s+before\s+(\d+)'?\s*\?$/i.exec(text.trim());
  const event = m && EVENTS[m[1].toLowerCase()];
  return m && event ? `${event} قبل از دقیقهٔ ${formatNumber(Number(m[2]))}؟` : text;
};

const yn = (a: string | null | undefined) => (a === "Yes" ? "yes" : a === "No" ? "no" : null);

/**
 * What the live panel shows: the open question, or one that has closed
 * ("waiting" for its result, or "done" with it). `outcome` is how your answer went.
 */
export type CurrentQuestion =
  | { kind: "open"; id: string; question: LiveQuestion; myAnswer: "yes" | "no" | null }
  | { kind: "waiting" | "done"; id: string; index: number; total: number; text: string; myAnswer: "yes" | "no" | null; correct: "yes" | "no" | null; outcome: "right" | "wrong" | "void" | null };

/**
 * The open question; null when none is open (the server answers 204). The live hub refetches it the moment
 * something changes (`useLiveSocket`); the poll is the fallback: every 5s without the hub, every 30s with it.
 * `enabled: false` (a match that hasn't started) asks nothing.
 */
export const useCurrentQuestion = (matchId: string, enabled = true) =>
  useQuery({
    queryKey: ["live", "question", matchId],
    enabled,
    refetchInterval: useHubConnected() ? 30_000 : 5_000,
    queryFn: async (): Promise<CurrentQuestion | null> => {
      const res = await fetch(`/api/predictions/live/${matchId}/questions/current`);
      if (res.status === 204) return null;
      if (!res.ok) throw new ApiError(res.status === 401 ? "unauthorized" : "server", `HTTP ${res.status}`);
      const q = Question.parse(await res.json());
      const myAnswer = yn(q.myAnswer);
      if (!q.open) {
        const done = q.status === "Resolved" || q.status === "Void";
        const outcome = q.myOutcome === "Right" ? "right" : q.myOutcome === "Wrong" ? "wrong" : q.status === "Void" ? "void" : null;
        return { kind: done ? "done" : "waiting", id: q.questionId, index: q.index, total: q.total, text: faQuestion(q.text), myAnswer, correct: yn(q.correctAnswer), outcome };
      }
      return {
        kind: "open",
        id: q.questionId,
        myAnswer,
        question: {
          index: q.index,
          total: q.total,
          text: faQuestion(q.text),
          seconds: Math.max(0, Math.round((Date.parse(q.closesAtUtc) - Date.now()) / 1000)),
          yesShare: q.yesShare,
          resolvesAt: `دقیقهٔ ${q.deadlineMinute}`,
        },
      };
    },
  });

const Me = z.object({ calls: n, right: n, points: n, streak: n });

/** Your tally on this match. `fast` polls quickly while a result is still being waited on. */
export function useLiveStats(matchId: string, fast = false, enabled = true) {
  const pushed = useHubConnected();
  return useQuery({ queryKey: ["live", "me", matchId], enabled, queryFn: () => getJson(`predictions/live/${matchId}/me`, Me), refetchInterval: fast ? 4_000 : pushed ? 30_000 : 15_000 });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Sends your Yes / No for the question; the question and your stats refresh behind it.
 * A server hiccup or a dropped connection is tried again (twice); a refusal (the question
 * closed, not signed in) is not. Resolves `true` once the server has your answer, `false` when it
 * hasn't, so the card can say so instead of looking answered.
 */
export function useAnswerQuestion(matchId: string, questionId: string) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (answer: "yes" | "no") => {
      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await fetch(`/api/predictions/live/${matchId}/questions/${questionId}/answer`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ answer: answer === "yes" ? "Yes" : "No" }),
        }).catch(() => null);
        if (res?.ok) return;
        // a retry that hits "already answered" means the first try did get through
        if (res?.status === 409 && attempt > 0) return;
        if (res && res.status < 500) throw new ApiError("server", `HTTP ${res.status}`);
        await wait(600 * (attempt + 1));
      }
      throw new ApiError("server", "unreachable");
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["live", "question", matchId] });
      void qc.invalidateQueries({ queryKey: ["live", "me", matchId] });
    },
  });
  return (a: "yes" | "no") => m.mutateAsync(a).then(() => true, () => false);
}
