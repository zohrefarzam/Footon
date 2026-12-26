"use client";

import { useState } from "react";
import { Check, ChevronRight, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { Coin } from "@/components/footon/coin";
import { SectionHeading } from "@/components/footon/section-heading";
import { Card } from "@/components/ui/card";
import { formatNumber, formatSigned } from "@/lib/format";
import { useAnswerQuestion, useTodayQuestions, type Question, type Slot } from "@/lib/questions/api";
import { cn } from "@/lib/utils";

/** A slot whose window has closed (or has no round yet) accepts no more answers. */
const CLOSED = /closed|ended|expired|locked|finished|settled/i;
const DIGITS = "۱۲۳۴۵۶۷۸۹";

function QuestionCard({
  q,
  slot,
  index,
  total,
  onNext,
}: {
  q: Question;
  slot: Slot;
  index: number;
  total: number;
  onNext?: () => void;
}) {
  const answer = useAnswerQuestion();
  const picked = q.selectedOption ?? null;
  const correct = q.correctOption ?? null;
  const answered = picked !== null;
  const closed = !slot.roundId || CLOSED.test(slot.state);

  return (
    <Card className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground">
          {total > 1 ? `سؤال ${formatNumber(index + 1)} از ${formatNumber(total)}` : "سؤال امروز"}
        </p>
        {onNext && total > 1 && (
          <button
            type="button"
            aria-label="سؤال بعدی"
            onClick={onNext}
            className="-me-2 -my-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-transform duration-200 ease-spring active:scale-95 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        )}
      </div>

      <p className="text-[17px] leading-snug font-bold text-balance">{q.text}</p>

      <div className="grid grid-cols-2 gap-2" role="group" aria-label="گزینه‌ها">
        {q.options.map((opt, i) => {
          const revealed = answered && correct !== null;
          const isRight = revealed && correct === i;
          const isPick = picked === i;
          const wrongPick = answered && isPick && q.isCorrect === false;
          const sending = answer.isPending && answer.variables?.option === i;
          return (
            <button
              key={i}
              type="button"
              aria-pressed={isPick}
              disabled={answered || closed || answer.isPending}
              onClick={() => slot.roundId && answer.mutate({ roundId: slot.roundId, questionId: q.id, option: i })}
              className={cn(
                "flex min-h-11 w-full items-center gap-2 rounded-md border px-2.5 py-2 text-start outline-none",
                "transition-[transform,border-color,background-color,color] duration-200 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                "disabled:active:scale-100",
                isRight
                  ? "border-primary-line bg-primary-soft text-primary"
                  : wrongPick
                    ? "border-loss/60 bg-loss-soft text-loss"
                    : sending
                      ? "border-primary-line bg-primary-soft text-foreground"
                      : answered || closed
                        ? "border-line bg-surface text-muted-foreground opacity-60"
                        : "border-line-strong bg-surface-2 text-foreground hover:bg-surface-hover",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex w-4 shrink-0 items-center justify-center font-display text-xs font-bold",
                  isRight ? "text-primary" : wrongPick ? "text-loss" : "text-muted-foreground",
                )}
              >
                {isRight ? (
                  <Check className="size-3.5" strokeWidth={2.8} />
                ) : wrongPick ? (
                  <X className="size-3.5" strokeWidth={2.8} />
                ) : (
                  (DIGITS[i] ?? formatNumber(i + 1))
                )}
              </span>
              <span className="min-w-0 text-[13px] leading-snug font-semibold">{opt}</span>
              {isRight && <span className="sr-only">جواب درست</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-auto flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {answered ? (
          <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={cn("font-semibold", q.isCorrect ? "text-primary" : "text-muted-foreground")}>
              {q.isCorrect === true ? "درست زدی" : q.isCorrect === false ? "این یکی نشد" : "جوابت ثبت شد"}
            </span>
            {q.isCorrect === true && (q.coinsAwarded ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 font-display text-sm font-bold text-live">
                {formatSigned(q.coinsAwarded ?? 0)}
                <Coin className="size-3.5 text-[8px]" />
                <span className="font-sans text-xs font-normal text-muted-foreground">سکه گرفتی</span>
              </span>
            )}
          </p>
        ) : closed ? (
          <p className="text-muted-foreground">مهلت این سؤال تموم شده.</p>
        ) : answer.isError ? (
          <p role="alert" className="text-muted-foreground">
            جوابت ثبت نشد. یه بار دیگه بزن.
          </p>
        ) : (
          <p className="text-muted-foreground">یکی را بزن تا جوابت ثبت شه.</p>
        )}
      </div>
    </Card>
  );
}

const PEEK = 10;
const MAX_VISIBLE_DEPTH = 2;

/**
 * Home's daily question as a swipeable card stack (Aceternity's Card Stack):
 * the top question card, with the next questions peeking out behind it at a
 * smaller scale. Drag the card sideways or tap the next arrow to move it to
 * the back of the stack. Options are a 2×2 quiz grid; one tap answers and the
 * result stays on the card.
 */
export function DailyQuestions() {
  const { data } = useTodayQuestions();
  const reduce = useReducedMotion();
  const [front, setFront] = useState(0);
  const items = data?.slots.flatMap((slot) => slot.questions.map((q) => ({ q, slot }))) ?? [];
  if (!data || items.length === 0) return null;

  const total = items.length;
  const top = front % total;
  const next = () => setFront((f) => (f + 1) % total);

  return (
    <section aria-labelledby="daily-questions">
      <SectionHeading
        id="daily-questions"
        title="سؤال روز"
        meta={
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Coin className="size-4 text-[8px]" />
            <span className="font-display text-sm font-bold text-live">{formatNumber(data.coinsPerCorrectAnswer)}</span>
            سکه برای جواب درست
          </span>
        }
        className="mb-2.5"
      />
      <div
        className="relative grid"
        style={{ paddingTop: Math.min(total - 1, MAX_VISIBLE_DEPTH) * PEEK }}
        aria-roledescription={total > 1 ? "carousel" : undefined}
      >
        {items.map(({ q, slot }, idx) => {
          const depth = (idx - top + total) % total;
          const isFront = depth === 0;
          const peekDepth = Math.min(depth, MAX_VISIBLE_DEPTH);
          return (
            <motion.div
              key={q.id}
              initial={false}
              inert={!isFront}
              drag={isFront && total > 1 ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.55}
              dragMomentum={false}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 60 || Math.abs(info.velocity.x) > 500) next();
              }}
              whileDrag={isFront && total > 1 ? { rotate: 2, zIndex: total + 1 } : undefined}
              animate={{ y: -peekDepth * PEEK, scale: 1 - peekDepth * 0.05, opacity: depth > MAX_VISIBLE_DEPTH ? 0 : 1 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 30 }}
              style={{ gridArea: "1 / 1", transformOrigin: "top center", zIndex: total - depth }}
              className={cn("touch-pan-y", !isFront && "pointer-events-none")}
            >
              <QuestionCard q={q} slot={slot} index={idx} total={total} onNext={isFront ? next : undefined} />
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
