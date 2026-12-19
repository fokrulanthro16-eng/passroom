"use client";

import {
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { DesktopShell } from "./DesktopShell";
import { useEasyView } from "@/hooks/useEasyView";
import { getStoredGuestName, saveGuestName } from "@/lib/identity";
import { getRoomRepository, isLocalPreviewMode } from "@/lib/roomStore";
import {
  MAX_NAME_LEN,
  MAX_TITLE_LEN,
  MAX_WHERE_WHEN_LEN,
  STARTER_TEMPLATES,
} from "@/lib/sanitize";
import type { StarterKind } from "@/lib/types";

const noopSubscribe = () => () => {};

export function HomeClient() {
  const router = useRouter();
  const { easyView, toggleEasyView } = useEasyView();

  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const storedName = isClient ? getStoredGuestName(false, null, "") : "";
  const isLocalPreview = isClient ? isLocalPreviewMode() : false;

  const [starterKind, setStarterKind] = useState<StarterKind | null>(null);
  const [title, setTitle] = useState("");
  const [whereWhen, setWhereWhen] = useState("");
  const [creatorNameDraft, setCreatorNameDraft] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [digits, setDigits] = useState<string[]>(["", "", "", ""]);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const creatorName = creatorNameDraft ?? storedName;

  const handleSelectStarter = (kind: StarterKind) => {
    if (starterKind === kind) {
      setStarterKind(null);
      return;
    }
    const tpl = STARTER_TEMPLATES.find((t) => t.kind === kind);
    if (!tpl) return;
    setStarterKind(kind);
    setTitle(tpl.title);
    setWhereWhen(tpl.whereWhen);
    setCreateError("");
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError("");
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setCreateError("Give your room a short name.");
      return;
    }
    setCreating(true);
    try {
      const savedName = creatorName.trim()
        ? saveGuestName(false, creatorName)
        : "Daniel";
      const repo = getRoomRepository();
      const room = await repo.createRoom({
        title: cleanTitle,
        whereWhen: whereWhen.trim(),
        creatorName: savedName,
        starterKind,
      });
      router.push(`/room/${room.code}`);
    } catch {
      setCreateError("Could not create room. Please try again.");
      setCreating(false);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    setJoinError("");
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }
    if (cleaned.length > 1) {
      const next = ["", "", "", ""];
      cleaned
        .slice(0, 4)
        .split("")
        .forEach((ch, i) => {
          if (index + i < 4) next[index + i] = ch;
        });
      setDigits((prev) => prev.map((v, i) => (i >= index && next[i] ? next[i] : v)));
      const focusIdx = Math.min(3, index + cleaned.length);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleDigitPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim();
    if (pasted.toUpperCase() === "DEMO") {
      e.preventDefault();
      router.push("/room/DEMO");
      return;
    }
    const onlyDigits = pasted.replace(/\D/g, "").slice(0, 4);
    if (onlyDigits.length > 0) {
      e.preventDefault();
      const next = ["", "", "", ""];
      onlyDigits.split("").forEach((ch, i) => {
        next[i] = ch;
      });
      setDigits(next);
      setJoinError("");
      otpRefs.current[Math.min(3, onlyDigits.length - 1)]?.focus();
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    setJoinError("");
    const code = digits.join("");
    if (code.length !== 4) {
      setJoinError("Enter all 4 digits.");
      return;
    }
    setJoining(true);
    try {
      const repo = getRoomRepository();
      const exists = await repo.roomExists(code);
      if (!exists) {
        setJoinError(`No room found for ${code}.`);
        setJoining(false);
        return;
      }
      router.push(`/room/${code}`);
    } catch {
      router.push(`/room/${code}`);
    }
  };

  return (
    <DesktopShell primaryLabel={creatorName.trim() || "Daniel"}>
      <main className="min-h-full flex flex-col px-4 sm:px-5 pt-3 pb-5 pr-safe-bottom">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 pb-3 pr-divider-b">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark size={26} />
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--pr-ink)]">
              PassRoom
            </span>
          </div>

          <button
            type="button"
            onClick={toggleEasyView}
            aria-pressed={easyView}
            aria-label={easyView ? "Turn off Easy View" : "Turn on Easy View"}
            className="pr-tap rounded-[10px] px-3 inline-flex items-center justify-center text-[13.5px] font-semibold tracking-[-0.01em] shrink-0"
            style={
              easyView
                ? {
                    backgroundColor: "var(--pr-accent)",
                    color: "#FFFFFF",
                    border: "var(--pr-border-w) solid var(--pr-accent)",
                    minWidth: "var(--pr-tap-min)",
                  }
                : {
                    backgroundColor: "var(--pr-surface)",
                    color: "var(--pr-ink)",
                    border: "var(--pr-border-w) solid var(--pr-divider)",
                    minWidth: "var(--pr-tap-min)",
                  }
            }
          >
            A+
          </button>
        </header>

        {/* Direct editorial headline */}
        <section className="pt-4 pb-3">
          <h1 className="pr-text-title text-[25px] leading-[1.18] font-semibold tracking-[-0.03em] text-[var(--pr-ink)] text-balance">
            One calm room for real-life plans.
          </h1>
          <p className="pr-text-body mt-1.5 text-[14px] leading-snug text-[var(--pr-ink-secondary)]">
            No accounts. No dead group chats. Clears automatically in 24 hours.
          </p>
        </section>

        {/* Primary tool panel: New 24h room */}
        <section
          aria-labelledby="new-room-heading"
          className="pr-surface rounded-[14px] p-3.5"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2
              id="new-room-heading"
              className="pr-text-section text-[15px] font-semibold tracking-[-0.015em] text-[var(--pr-ink)]"
            >
              New 24h room
            </h2>
            <span className="pr-text-meta text-[12px] text-[var(--pr-ink-secondary)]">
              Clears in 24h
            </span>
          </div>

          {/* 1-tap starter chips */}
          <div
            className="flex flex-wrap gap-1.5 mb-3.5"
            role="group"
            aria-label="Room starter templates"
          >
            {STARTER_TEMPLATES.map((tpl) => {
              const active = starterKind === tpl.kind;
              return (
                <button
                  key={tpl.kind}
                  type="button"
                  onClick={() => handleSelectStarter(tpl.kind)}
                  aria-pressed={active}
                  className="pr-tap rounded-lg px-3 text-[13px] font-medium"
                  style={
                    active
                      ? {
                          minHeight: easyView ? "56px" : "40px",
                          backgroundColor: "var(--pr-accent-fill)",
                          color: "var(--pr-accent)",
                          border: "var(--pr-border-w) solid var(--pr-accent-border)",
                        }
                      : {
                          minHeight: easyView ? "56px" : "40px",
                          backgroundColor: "var(--pr-canvas)",
                          color: "var(--pr-ink)",
                          border: "var(--pr-border-w) solid var(--pr-divider)",
                        }
                  }
                >
                  {tpl.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleCreate} className="flex flex-col gap-2.5">
            <div>
              <label
                htmlFor="room-title"
                className="pr-text-meta block text-[12.5px] font-medium text-[var(--pr-ink-secondary)] mb-1"
              >
                Room name
              </label>
              <input
                id="room-title"
                type="text"
                maxLength={MAX_TITLE_LEN}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setCreateError("");
                }}
                placeholder="Friday dinner"
                className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
              />
            </div>

            <div>
              <label
                htmlFor="room-where"
                className="pr-text-meta block text-[12.5px] font-medium text-[var(--pr-ink-secondary)] mb-1"
              >
                Where &amp; when (optional)
              </label>
              <input
                id="room-where"
                type="text"
                maxLength={MAX_WHERE_WHEN_LEN}
                value={whereWhen}
                onChange={(e) => setWhereWhen(e.target.value)}
                placeholder="Corner Bistro · Tonight, 7:30 PM"
                className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
              />
            </div>

            <div>
              <label
                htmlFor="creator-name"
                className="pr-text-meta block text-[12.5px] font-medium text-[var(--pr-ink-secondary)] mb-1"
              >
                Your name
              </label>
              <input
                id="creator-name"
                type="text"
                maxLength={MAX_NAME_LEN}
                value={creatorName}
                onChange={(e) => setCreatorNameDraft(e.target.value)}
                placeholder="Daniel"
                className="pr-input w-full rounded-[10px] px-3.5 text-[15px]"
              />
            </div>

            {createError ? (
              <p
                role="alert"
                className="rounded-lg px-3 py-2 text-[13px] font-medium"
                style={{
                  backgroundColor: "var(--pr-alert-bg)",
                  color: "var(--pr-alert-ink)",
                }}
              >
                {createError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={creating}
              className="pr-btn-primary w-full rounded-[10px] text-[15px] font-semibold mt-1 disabled:opacity-60"
            >
              {creating ? "Creating..." : "Create room"}
            </button>
          </form>
        </section>

        {/* Divider + Have a code? */}
        <section aria-labelledby="join-heading" className="mt-4 pt-3.5 pr-divider-t">
          <h2
            id="join-heading"
            className="pr-text-section text-[14px] font-semibold text-[var(--pr-ink)] mb-2.5"
          >
            Have a code?
          </h2>

          <form onSubmit={handleJoin} className="flex items-stretch gap-2">
            <div
              className="grid grid-cols-4 gap-1.5 flex-1 min-w-0"
              role="group"
              aria-label="4-digit room code"
            >
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={4}
                  aria-label={`Digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                  onPaste={handleDigitPaste}
                  placeholder="·"
                  className="pr-input w-full min-w-0 rounded-[10px] text-center font-mono tabular-nums text-[19px] font-semibold text-[var(--pr-ink)]"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={joining}
              className="pr-btn-secondary shrink-0 rounded-[10px] px-4 text-[14.5px] font-semibold disabled:opacity-60"
            >
              {joining ? "..." : "Join"}
            </button>
          </form>

          {joinError ? (
            <p
              role="alert"
              className="mt-2 rounded-lg px-3 py-1.5 text-[12.5px] font-medium"
              style={{
                backgroundColor: "var(--pr-alert-bg)",
                color: "var(--pr-alert-ink)",
              }}
            >
              {joinError}
            </p>
          ) : null}
        </section>

        {/* Zero-friction live demo link */}
        <div className="mt-3.5">
          <Link
            href="/room/DEMO"
            className="pr-btn-secondary w-full rounded-[12px] px-4 flex items-center justify-between gap-2 text-[14.5px] font-medium text-[var(--pr-ink)]"
          >
            <span>Open live demo room</span>
            <ArrowRight
              className="w-4 h-4 text-[var(--pr-accent)] shrink-0"
              strokeWidth={2}
            />
          </Link>
        </div>

        {isLocalPreview ? (
          <p className="mt-3 pb-1 text-center text-[11.5px] text-[var(--pr-ink-secondary)]">
            Local preview · Syncs across tabs &amp; mirror
          </p>
        ) : null}
      </main>
    </DesktopShell>
  );
}
