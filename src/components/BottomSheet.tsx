"use client";

import { useEffect, useId, type ReactNode } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: BottomSheetProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="pr-backdrop fixed inset-0 bg-[#18181B]/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="pr-sheet-panel relative z-10 w-full max-w-[430px] max-h-[88%] flex flex-col rounded-t-[20px] pr-surface pr-safe-bottom"
        style={{
          borderBottom: "none",
          borderLeft: "var(--pr-border-w) solid var(--pr-divider)",
          borderRight: "var(--pr-border-w) solid var(--pr-divider)",
          borderTop: "var(--pr-border-w) solid var(--pr-divider)",
        }}
      >
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="w-9 h-1 rounded-full bg-[#D6D3CB]" aria-hidden="true" />
        </div>
        <div className="flex items-start justify-between gap-3 px-5 pt-2 pb-3 pr-divider-b">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="pr-text-section text-[17px] font-semibold tracking-[-0.015em] text-[var(--pr-ink)]"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="pr-text-meta mt-0.5 text-[13px] text-[var(--pr-ink-secondary)]">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="pr-tap -mr-2 -mt-1 flex items-center justify-center rounded-lg px-2 text-[var(--pr-ink-secondary)] hover:text-[var(--pr-ink)] hover:bg-[#F2F0EA] shrink-0"
            style={{ minWidth: "var(--pr-tap-min)" }}
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="overflow-y-auto passroom-scroll px-5 pt-4 pb-3">
          {children}
        </div>
      </div>
    </div>
  );
}
