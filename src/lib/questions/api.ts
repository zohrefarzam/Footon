"use client";

/**
 * The daily question from the questions service: `/today` returns today's
 * slots (each a round with four-option questions), and an answer goes to
 * `/rounds/{roundId}/answers`, which returns the result and the new balance.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { getJson } from "@/lib/api/get";
import { responseError } from "@/lib/api/problem";
import { ApiError } from "@/lib/gamification/api/client";
import { gamificationKeys } from "@/lib/gamification/queries";

const n = z.coerce.number();

export const Question = z.object({
  id: z.string(),
  text: z.string(),
  options: z.array(z.string()),
  selectedOption: n.nullish(),
  correctOption: n.nullish(),
  isCorrect: z.boolean().nullish(),
  coinsAwarded: n.nullish(),
});
export type Question = z.infer<typeof Question>;

export const Slot = z.object({
  slot: z.string(),
  state: z.string(),
  roundId: z.string().nullish(),
  questions: z.array(Question),
});
export type Slot = z.infer<typeof Slot>;

export const Today = z.object({
  date: z.string(),
  timeZone: z.string(),
  coinsPerCorrectAnswer: n,
  slots: z.array(Slot),
});
export type Today = z.infer<typeof Today>;

const Answer = z.object({
  questionId: z.string(),
  selectedOption: n,
  correctOption: n,
  isCorrect: z.boolean(),
  coinsAwarded: n,
  coins: n.nullish(),
});

const todayKey = ["questions", "today"] as const;

/** Today's questions; polled so a slot that opens or closes updates on its own. */
export const useTodayQuestions = () =>
  useQuery({
    queryKey: todayKey,
    queryFn: () => getJson("questions/today", Today),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

/** Posts one answer; the cache takes the server's result, and the balance is refetched. */
export function useAnswerQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ roundId, questionId, option }: { roundId: string; questionId: string; option: number }) => {
      const res = await fetch(`/api/questions/rounds/${roundId}/answers`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ questionId, option }),
      }).catch(() => null);
      if (!res) throw new ApiError("offline");
      if (!res.ok) throw await responseError(res);
      const parsed = Answer.safeParse(await res.json().catch(() => null));
      if (!parsed.success) throw new ApiError("invalid_response", parsed.error.message);
      return parsed.data;
    },
    onSuccess: (a) => {
      qc.setQueryData<Today>(todayKey, (t) =>
        t && {
          ...t,
          slots: t.slots.map((s) => ({
            ...s,
            questions: s.questions.map((q) =>
              q.id === a.questionId
                ? { ...q, selectedOption: a.selectedOption, correctOption: a.correctOption, isCorrect: a.isCorrect, coinsAwarded: a.coinsAwarded }
                : q,
            ),
          })),
        },
      );
      void qc.invalidateQueries({ queryKey: gamificationKeys.progress });
    },
  });
}
