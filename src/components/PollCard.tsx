"use client";

import { Check, Square, Volume2 } from "lucide-react";
import type { Poll } from "@/lib/types";

interface PollCardProps {
  poll: Poll;
  selectedOptionId: string | null;
  onVote: (pollId: string, optionId: string) => void;
  easyView: boolean;
  speechSupported: boolean;
  isSpeaking: boolean;
  onToggleSpeak: () => void;
  disabled?: boolean;
}

export function PollCard({
  poll,
  selectedOptionId,
  onVote,
  easyView,
  speechSupported,
  isSpeaking,
  onToggleSpeak,
  disabled = false,
}: PollCardProps) {
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
  const maxVotes = poll.options.reduce((m, opt) => Math.max(m, opt.votes), 0);

  return (
    <article className="py-4 pr-divider-b last:border-b-0">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h3 className="pr-text-body text-[15px] font-semibold leading-snug text-[var(--pr-ink)] break-words">
            {poll.question}
          </h3>
          <p className="pr-text-meta mt-0.5 text-[12px] text-[var(--pr-ink-secondary)]">
            <span className="font-mono tabular-nums">{totalVotes}</span>{" "}
            {totalVotes === 1 ? "vote" : "votes"}
            {selectedOptionId ? " · Tap another to switch" : " · Tap to vote"}
          </p>
        </div>

        {easyView && speechSupported ? (
          <button
            type="button"
            onClick={onToggleSpeak}
            aria-label={isSpeaking ? "Stop reading poll" : "Listen to poll"}
            className="pr-btn-secondary shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 text-[14px] font-medium"
          >
            {isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" strokeWidth={1.9} />
                <span>Listen</span>
              </>
            )}
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        {poll.options.map((opt) => {
          const isSelected = selectedOptionId === opt.id;
          const pct =
            totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
          const isLeading = totalVotes > 0 && maxVotes > 0 && opt.votes === maxVotes;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              data-selected={isSelected ? "true" : "false"}
              onClick={() => onVote(poll.id, opt.id)}
              aria-pressed={isSelected}
              className="pr-poll-row relative w-full overflow-hidden rounded-[10px] text-left flex items-center justify-between gap-3 px-3.5 py-2.5 disabled:opacity-60"
            >
              {/* Animated progress fill */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-300 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: isSelected
                    ? "var(--pr-accent-fill)"
                    : easyView
                    ? "rgba(15, 63, 51, 0.12)"
                    : "rgba(24, 24, 27, 0.065)",
                }}
              />

              <span className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1">
                <span
                  aria-hidden="true"
                  className="shrink-0 w-4.5 h-4.5 rounded-full flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? "var(--pr-accent)"
                      : "transparent",
                    border: isSelected
                      ? "1.5px solid var(--pr-accent)"
                      : easyView
                      ? "2px solid #18181B"
                      : "1.5px solid #7C7A72",
                  }}
                >
                  {isSelected ? (
                    <Check className="w-3 h-3 text-white" strokeWidth={2.75} />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`pr-text-body block text-[14.5px] leading-snug text-[var(--pr-ink)] break-words ${
                      isSelected ? "font-semibold" : "font-medium"
                    }`}
                  >
                    {opt.label}
                  </span>
                  {isLeading ? (
                    <span className="pr-text-meta block text-[11px] font-medium text-[var(--pr-accent)] mt-0.5">
                      Leading
                    </span>
                  ) : null}
                </span>
              </span>

              <span className="relative z-10 shrink-0 text-right font-mono tabular-nums leading-tight">
                <span className="block text-[13px] font-semibold text-[var(--pr-ink)]">
                  {pct}%
                </span>
                <span className="block text-[11px] text-[var(--pr-ink-secondary)]">
                  {opt.votes}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </article>
  );
}
