"use client";

import { useState, type FormEvent } from "react";
import { BottomSheet } from "./BottomSheet";
import { MAX_OPTION_LEN, MAX_POLL_QUESTION_LEN, MAX_TASK_LEN } from "@/lib/sanitize";

interface AddItemSheetProps {
  open: boolean;
  onClose: () => void;
  onAddPoll: (question: string, options: string[]) => Promise<void>;
  onAddTask: (label: string) => Promise<void>;
}

export function AddItemSheet({
  open,
  onClose,
  onAddPoll,
  onAddTask,
}: AddItemSheetProps) {
  const [mode, setMode] = useState<"vote" | "task">("vote");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [taskLabel, setTaskLabel] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const resetAndClose = () => {
    setMode("vote");
    setError("");
    setQuestion("");
    setOptions(["", ""]);
    setTaskLabel("");
    setSaving(false);
    onClose();
  };

  const handleAddOption = () => {
    if (options.length < 5) {
      setOptions((prev) => [...prev, ""]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "task") {
      const cleaned = taskLabel.trim();
      if (!cleaned) {
        setError("Enter an item to add.");
        return;
      }
      setSaving(true);
      try {
        await onAddTask(cleaned);
        resetAndClose();
      } catch {
        setError("Could not save. Try again.");
        setSaving(false);
      }
      return;
    }

    const cleanQ = question.trim();
    const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
    if (!cleanQ) {
      setError("Write a short question.");
      return;
    }
    if (cleanOpts.length < 2) {
      setError("Add at least two choices.");
      return;
    }

    setSaving(true);
    try {
      await onAddPoll(cleanQ, cleanOpts);
      resetAndClose();
    } catch {
      setError("Could not save. Try again.");
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={resetAndClose}
      title="Add to room"
      subtitle="Shows up on everyone's phone right away."
    >
      {/* Clean 2-way switch */}
      <div
        role="tablist"
        aria-label="Item type"
        className="grid grid-cols-2 gap-1 p-1 rounded-[10px] mb-4"
        style={{
          backgroundColor: "#EFECE5",
          border: "var(--pr-border-w) solid var(--pr-divider)",
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "vote"}
          onClick={() => {
            setMode("vote");
            setError("");
          }}
          className="pr-tap rounded-lg text-[14px] font-semibold transition-colors"
          style={
            mode === "vote"
              ? {
                  backgroundColor: "var(--pr-surface)",
                  color: "var(--pr-ink)",
                  boxShadow: "0 1px 1px rgba(0,0,0,0.06)",
                }
              : {
                  backgroundColor: "transparent",
                  color: "var(--pr-ink-secondary)",
                }
          }
        >
          Vote
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "task"}
          onClick={() => {
            setMode("task");
            setError("");
          }}
          className="pr-tap rounded-lg text-[14px] font-semibold transition-colors"
          style={
            mode === "task"
              ? {
                  backgroundColor: "var(--pr-surface)",
                  color: "var(--pr-ink)",
                  boxShadow: "0 1px 1px rgba(0,0,0,0.06)",
                }
              : {
                  backgroundColor: "transparent",
                  color: "var(--pr-ink-secondary)",
                }
          }
        >
          Checklist item
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {mode === "vote" ? (
          <>
            <div>
              <label
                htmlFor="poll-question"
                className="pr-text-meta block text-[13px] font-medium text-[var(--pr-ink)] mb-1.5"
              >
                Question
              </label>
              <input
                id="poll-question"
                type="text"
                maxLength={MAX_POLL_QUESTION_LEN}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Where should we sit?"
                className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="pr-text-meta text-[13px] font-medium text-[var(--pr-ink)]">
                Choices
              </span>
              {options.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  aria-label={`Choice ${idx + 1}`}
                  maxLength={MAX_OPTION_LEN}
                  value={opt}
                  onChange={(e) => {
                    const next = [...options];
                    next[idx] = e.target.value;
                    setOptions(next);
                  }}
                  placeholder={idx === 0 ? "Inside booth" : idx === 1 ? "Patio table" : `Choice ${idx + 1}`}
                  className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
                />
              ))}
              {options.length < 5 ? (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="pr-tap self-start text-[13.5px] font-medium text-[var(--pr-accent)] px-1"
                >
                  + Add another choice
                </button>
              ) : null}
            </div>
          </>
        ) : (
          <div>
            <label
              htmlFor="task-label"
              className="pr-text-meta block text-[13px] font-medium text-[var(--pr-ink)] mb-1.5"
            >
              What needs to happen or be brought?
            </label>
            <input
              id="task-label"
              type="text"
              maxLength={MAX_TASK_LEN}
              value={taskLabel}
              onChange={(e) => setTaskLabel(e.target.value)}
              placeholder="Extra napkins and cups"
              className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
            />
          </div>
        )}

        {error ? (
          <p
            role="alert"
            className="rounded-lg px-3 py-2 text-[13px] font-medium"
            style={{
              backgroundColor: "var(--pr-alert-bg)",
              color: "var(--pr-alert-ink)",
            }}
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="pr-btn-primary w-full rounded-[10px] text-[15px] font-semibold mt-1 disabled:opacity-60"
        >
          {saving ? "Saving..." : mode === "vote" ? "Post vote" : "Add item"}
        </button>
      </form>
    </BottomSheet>
  );
}
