"use client";

import { useState, type FormEvent } from "react";
import { BottomSheet } from "./BottomSheet";
import {
  MAX_MAP_URL_LEN,
  MAX_TITLE_LEN,
  MAX_WHERE_WHEN_LEN,
  sanitizeMapUrl,
} from "@/lib/sanitize";

interface EditDetailsSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  whereWhen: string;
  mapUrl: string;
  onSave: (patch: { title?: string; whereWhen: string; mapUrl: string }) => Promise<void>;
}

function EditDetailsForm({
  title,
  whereWhen,
  mapUrl,
  onSave,
  onClose,
}: Omit<EditDetailsSheetProps, "open">) {
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftWhere, setDraftWhere] = useState(whereWhen);
  const [draftMap, setDraftMap] = useState(mapUrl);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const rawMap = draftMap.trim();
    if (rawMap && !sanitizeMapUrl(rawMap)) {
      setError("Enter a valid https map link or leave blank.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: draftTitle.trim() || title,
        whereWhen: draftWhere,
        mapUrl: rawMap,
      });
      onClose();
    } catch {
      setError("Could not update details.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <div>
        <label
          htmlFor="edit-title"
          className="pr-text-meta block text-[13px] font-medium text-[var(--pr-ink)] mb-1.5"
        >
          Room name
        </label>
        <input
          id="edit-title"
          type="text"
          maxLength={MAX_TITLE_LEN}
          value={draftTitle}
          onChange={(e) => setDraftTitle(e.target.value)}
          className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
        />
      </div>

      <div>
        <label
          htmlFor="edit-where"
          className="pr-text-meta block text-[13px] font-medium text-[var(--pr-ink)] mb-1.5"
        >
          Where &amp; when
        </label>
        <input
          id="edit-where"
          type="text"
          maxLength={MAX_WHERE_WHEN_LEN}
          value={draftWhere}
          onChange={(e) => setDraftWhere(e.target.value)}
          placeholder="Corner Bistro · Tonight, 7:30 PM"
          className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
        />
      </div>

      <div>
        <label
          htmlFor="edit-map"
          className="pr-text-meta block text-[13px] font-medium text-[var(--pr-ink)] mb-1.5"
        >
          Map link (optional)
        </label>
        <input
          id="edit-map"
          type="text"
          inputMode="url"
          maxLength={MAX_MAP_URL_LEN}
          value={draftMap}
          onChange={(e) => setDraftMap(e.target.value)}
          placeholder="maps.google.com/?q=..."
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
        disabled={saving}
        className="pr-btn-primary w-full rounded-[10px] text-[15px] font-semibold mt-1 disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save details"}
      </button>
    </form>
  );
}

export function EditDetailsSheet({
  open,
  onClose,
  title,
  whereWhen,
  mapUrl,
  onSave,
}: EditDetailsSheetProps) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Edit plan details"
      subtitle="Pinned at the top of the room."
    >
      {open ? (
        <EditDetailsForm
          key={`${title}|${whereWhen}|${mapUrl}`}
          title={title}
          whereWhen={whereWhen}
          mapUrl={mapUrl}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </BottomSheet>
  );
}
