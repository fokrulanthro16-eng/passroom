"use client";

import { useState, type FormEvent } from "react";
import { BottomSheet } from "./BottomSheet";
import { MAX_NAME_LEN } from "@/lib/sanitize";

interface RenameSheetProps {
  open: boolean;
  onClose: () => void;
  currentName: string;
  onSave: (name: string) => string;
}

function RenameForm({
  currentName,
  onSave,
  onClose,
}: Omit<RenameSheetProps, "open">) {
  const [name, setName] = useState(currentName);
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError("Enter a short name.");
      return;
    }
    onSave(cleaned);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <div>
        <label
          htmlFor="guest-rename-input"
          className="pr-text-meta block text-[13px] font-medium text-[var(--pr-ink)] mb-1.5"
        >
          Display name
        </label>
        <input
          id="guest-rename-input"
          type="text"
          maxLength={MAX_NAME_LEN}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="First name"
          className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
        />
      </div>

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
        className="pr-btn-primary w-full rounded-[10px] text-[15px] font-semibold mt-1"
      >
        Save name
      </button>
    </form>
  );
}

export function RenameSheet({
  open,
  onClose,
  currentName,
  onSave,
}: RenameSheetProps) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Your name"
      subtitle="Shown when you claim checklist items or vote."
    >
      {open ? (
        <RenameForm
          key={currentName}
          currentName={currentName}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </BottomSheet>
  );
}
