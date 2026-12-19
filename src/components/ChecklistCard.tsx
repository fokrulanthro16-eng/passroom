"use client";

import { Check } from "lucide-react";
import { getFirstName } from "@/lib/sanitize";
import type { TaskItem } from "@/lib/types";

interface ChecklistCardProps {
  tasks: TaskItem[];
  deviceId: string;
  onToggleDone: (taskId: string) => void;
  onToggleClaim: (taskId: string) => void;
  disabled?: boolean;
}

export function ChecklistCard({
  tasks,
  deviceId,
  onToggleDone,
  onToggleClaim,
  disabled = false,
}: ChecklistCardProps) {
  const readyCount = tasks.filter((t) => t.done).length;

  return (
    <section aria-labelledby="bringing-heading">
      <div className="flex items-baseline justify-between gap-2 pb-2 pr-divider-b">
        <h2
          id="bringing-heading"
          className="pr-text-section text-[15px] font-semibold tracking-[-0.01em] text-[var(--pr-ink)]"
        >
          Who&apos;s bringing what
        </h2>
        <span className="pr-text-meta text-[12.5px] text-[var(--pr-ink-secondary)] shrink-0">
          <span className="font-mono tabular-nums">
            {readyCount} of {tasks.length}
          </span>{" "}
          ready
        </span>
      </div>

      {tasks.length === 0 ? (
        <p className="pr-text-body py-5 text-[14px] text-[var(--pr-ink-secondary)]">
          Nothing listed yet. Tap + Add below to drop an item.
        </p>
      ) : (
        <ul>
          {tasks.map((task) => {
            const claimedByMe = Boolean(deviceId && task.claimedById === deviceId);
            const claimLabel = claimedByMe
              ? "You"
              : task.claimedBy
              ? getFirstName(task.claimedBy)
              : "I'll bring this";

            return (
              <li
                key={task.id}
                className="flex items-center justify-between gap-2.5 py-2 pr-divider-b last:border-b-0"
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleDone(task.id)}
                  aria-label={
                    task.done
                      ? `Mark ${task.label} as not done`
                      : `Mark ${task.label} as done`
                  }
                  className="pr-tap flex-1 min-w-0 flex items-center gap-3 text-left rounded-lg pr-1 disabled:opacity-60"
                >
                  <span
                    aria-hidden="true"
                    className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
                    style={{
                      backgroundColor: task.done ? "var(--pr-accent)" : "transparent",
                      border: task.done
                        ? "1.5px solid var(--pr-accent)"
                        : "1.5px solid #7C7A72",
                    }}
                  >
                    {task.done ? (
                      <Check className="w-3.5 h-3.5 text-white" strokeWidth={2.75} />
                    ) : null}
                  </span>
                  <span
                    className={`pr-text-body text-[14.5px] leading-snug break-words min-w-0 transition-colors ${
                      task.done
                        ? "line-through text-[var(--pr-ink-secondary)]"
                        : "text-[var(--pr-ink)] font-medium"
                    }`}
                  >
                    {task.label}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleClaim(task.id)}
                  aria-pressed={claimedByMe}
                  className="pr-tap shrink-0 inline-flex items-center justify-center rounded-lg px-2.5 text-[12.5px] font-medium whitespace-nowrap disabled:opacity-60"
                  style={
                    claimedByMe
                      ? {
                          backgroundColor: "var(--pr-accent-fill)",
                          color: "var(--pr-accent)",
                          border: "var(--pr-border-w) solid var(--pr-accent-border)",
                        }
                      : task.claimedBy
                      ? {
                          backgroundColor: "#F2F0EA",
                          color: "var(--pr-ink)",
                          border: "var(--pr-border-w) solid transparent",
                        }
                      : {
                          backgroundColor: "var(--pr-surface)",
                          color: "var(--pr-ink-secondary)",
                          border: "var(--pr-border-w) solid var(--pr-divider)",
                        }
                  }
                >
                  {claimLabel}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
