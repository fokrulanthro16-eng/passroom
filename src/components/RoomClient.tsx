"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Plus,
  Share2,
  Square,
  Volume2,
} from "lucide-react";
import { AddItemSheet } from "./AddItemSheet";
import { ChecklistCard } from "./ChecklistCard";
import { DesktopShell } from "./DesktopShell";
import { EditDetailsSheet } from "./EditDetailsSheet";
import { ExpiredRoomView } from "./ExpiredRoomView";
import { PollCard } from "./PollCard";
import { RenameSheet } from "./RenameSheet";
import { ShareSheet } from "./ShareSheet";
import { useEasyView } from "@/hooks/useEasyView";
import { useRoom } from "@/hooks/useRoom";
import { useSpeech } from "@/hooks/useSpeech";
import { formatCountdown, getFirstName } from "@/lib/sanitize";

interface RoomClientProps {
  code: string;
}

export function RoomClient({ code }: RoomClientProps) {
  const searchParams = useSearchParams();
  const isMirror = searchParams.get("mirror") === "1";
  const queryGuest = searchParams.get("guest");

  const { easyView, toggleEasyView } = useEasyView();
  const { supported: speechSupported, speakingId, toggleSpeak } = useSpeech();

  const {
    room,
    loading,
    notFound,
    isExpired,
    syncStatus,
    nowMs,
    guestName,
    deviceId,
    myVotes,
    whisper,
    isLocalPreview,
    normalizedCode,
    renameGuest,
    vote,
    addPoll,
    addTask,
    toggleTaskDone,
    toggleTaskClaim,
    updateDetails,
    resetDemo,
  } = useRoom({ code, isMirror, queryGuest });

  const [addOpen, setAddOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);

  if (loading && !room) {
    return (
      <DesktopShell roomCode={normalizedCode} primaryLabel={getFirstName(guestName)}>
        <main className="min-h-full px-4 py-5 flex flex-col gap-4" aria-busy="true">
          <div className="flex items-center justify-between pb-3 pr-divider-b">
            <div className="h-6 w-40 rounded-md bg-[#E8E5DD]" />
            <div className="h-8 w-14 rounded-lg bg-[#E8E5DD]" />
          </div>
          <div className="h-20 w-full rounded-[12px] bg-[#ECE9E1]" />
          <div className="h-44 w-full rounded-[12px] bg-[#ECE9E1]" />
          <div className="h-36 w-full rounded-[12px] bg-[#ECE9E1]" />
        </main>
      </DesktopShell>
    );
  }

  if (notFound || !room) {
    return (
      <DesktopShell primaryLabel={getFirstName(guestName)}>
        <ExpiredRoomView kind="not-found" code={normalizedCode} />
      </DesktopShell>
    );
  }

  if (isExpired) {
    return (
      <DesktopShell primaryLabel={getFirstName(guestName)}>
        <ExpiredRoomView kind="expired" code={room.code} />
      </DesktopShell>
    );
  }

  const countdown =
    nowMs !== null
      ? formatCountdown(room.expiresAt, nowMs, room.isDemo)
      : { label: room.isDemo ? "Demo room" : "24h room", isUrgent: false, isExpired: false };

  const isOffline = syncStatus === "offline";
  const firstName = getFirstName(guestName);

  const whereWhenSpeech = `${room.title}. ${
    room.whereWhen ? `Where and when: ${room.whereWhen}.` : "No location set yet."
  }`;

  return (
    <DesktopShell roomCode={room.code} primaryLabel={firstName}>
      <div className="min-h-full flex flex-col relative">
        {/* Sticky header */}
        <header
          className="sticky top-0 z-30 px-3.5 pt-3 pb-2.5 pr-divider-b backdrop-blur-md"
          style={{
            backgroundColor: easyView
              ? "rgba(255,255,255,0.96)"
              : "rgba(247,246,242,0.92)",
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-1.5 min-w-0 flex-1">
              <Link
                href="/"
                aria-label="Back to PassRoom home"
                className="pr-tap -ml-1.5 shrink-0 inline-flex items-center justify-center rounded-lg text-[var(--pr-ink)] hover:bg-[#ECEAE3]"
                style={{ minWidth: "44px" }}
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
              </Link>

              <div className="min-w-0 flex-1 pt-0.5">
                <h1 className="pr-text-section text-[16.5px] font-semibold tracking-[-0.02em] leading-snug text-[var(--pr-ink)] break-words">
                  {room.title}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span
                    className="inline-flex items-center rounded px-1.5 py-0.5 font-mono tabular-nums text-[11px] font-medium"
                    style={
                      countdown.isUrgent
                        ? {
                            backgroundColor: "var(--pr-alert-bg)",
                            color: "var(--pr-alert-ink)",
                          }
                        : {
                            backgroundColor: "#ECEAE3",
                            color: "var(--pr-ink-secondary)",
                          }
                    }
                  >
                    {countdown.label}
                  </span>

                  {isOffline ? (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: "var(--pr-offline-bg)",
                        color: "var(--pr-offline-ink)",
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-current"
                        aria-hidden="true"
                      />
                      Saved offline · Will sync
                    </span>
                  ) : (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--pr-accent)]"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: "var(--pr-accent)" }}
                        aria-hidden="true"
                      />
                      Live
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setRenameOpen(true)}
                aria-label={`Change your name (${firstName})`}
                className="pr-tap max-w-[84px] rounded-[9px] px-2.5 inline-flex items-center justify-center text-[12.5px] font-medium text-[var(--pr-ink)] truncate"
                style={{
                  backgroundColor: "var(--pr-surface)",
                  border: "var(--pr-border-w) solid var(--pr-divider)",
                }}
              >
                <span className="truncate">{firstName}</span>
              </button>

              <button
                type="button"
                onClick={toggleEasyView}
                aria-pressed={easyView}
                aria-label={easyView ? "Turn off Easy View" : "Turn on Easy View"}
                className="pr-tap rounded-[9px] px-2.5 inline-flex items-center justify-center text-[13px] font-semibold shrink-0"
                style={
                  easyView
                    ? {
                        backgroundColor: "var(--pr-accent)",
                        color: "#FFFFFF",
                        border: "var(--pr-border-w) solid var(--pr-accent)",
                        minWidth: "46px",
                      }
                    : {
                        backgroundColor: "var(--pr-surface)",
                        color: "var(--pr-ink)",
                        border: "var(--pr-border-w) solid var(--pr-divider)",
                        minWidth: "46px",
                      }
                }
              >
                A+
              </button>
            </div>
          </div>
        </header>

        {/* Non-blocking live activity whisper */}
        {whisper ? (
          <div
            aria-live="polite"
            className="pointer-events-none fixed left-3 right-3 z-40 flex justify-center"
            style={{ top: "73px" }}
          >
            <div
              key={whisper.id}
              className="pr-whisper max-w-[350px] rounded-full px-3 py-1 text-[12px] leading-tight font-medium shadow-sm flex items-center gap-2"
              style={{
                backgroundColor: "#18181B",
                color: "#F7F6F2",
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: "#86C5B1" }}
                aria-hidden="true"
              />
              <span className="truncate">{whisper.text}</span>
            </div>
          </div>
        ) : null}

        {/* Single vertical scroll content */}
        <main className="flex-1 px-4 pt-4 pb-28 flex flex-col gap-6">
          {/* Pinned Where & When strip */}
          <section
            aria-label="Where and when"
            className="pr-surface rounded-[12px] p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="pr-text-meta text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--pr-ink-secondary)]">
                  Where &amp; when
                </p>
                <p className="pr-text-body mt-1 text-[15px] font-medium leading-snug text-[var(--pr-ink)] break-words">
                  {room.whereWhen || "Add a meeting spot or time."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="pr-tap -mr-1.5 -mt-1.5 shrink-0 rounded-lg px-2.5 text-[13px] font-medium text-[var(--pr-ink-secondary)] hover:text-[var(--pr-ink)] hover:bg-[#F2F0EA]"
              >
                Edit
              </button>
            </div>

            {room.mapUrl || (easyView && speechSupported) ? (
              <div className="mt-2.5 pt-2.5 pr-divider-t flex flex-wrap items-center gap-2">
                {room.mapUrl ? (
                  <a
                    href={room.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pr-tap inline-flex items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-[var(--pr-accent)] hover:bg-[var(--pr-accent-fill)]"
                    style={{ minHeight: easyView ? "56px" : "40px" }}
                  >
                    <span>Open map</span>
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
                  </a>
                ) : null}

                {easyView && speechSupported ? (
                  <button
                    type="button"
                    onClick={() => toggleSpeak("where-when", whereWhenSpeech)}
                    className="pr-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 text-[14px] font-medium ml-auto"
                  >
                    {speakingId === "where-when" ? (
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
            ) : null}
          </section>

          {/* Quick votes */}
          <section aria-labelledby="votes-heading">
            <div className="flex items-baseline justify-between gap-2 pb-1 pr-divider-b">
              <h2
                id="votes-heading"
                className="pr-text-section text-[15px] font-semibold tracking-[-0.01em] text-[var(--pr-ink)]"
              >
                Quick votes
              </h2>
              <span className="pr-text-meta font-mono tabular-nums text-[12px] text-[var(--pr-ink-secondary)]">
                {room.polls.length}
              </span>
            </div>

            {room.polls.length === 0 ? (
              <p className="pr-text-body py-5 text-[14px] text-[var(--pr-ink-secondary)]">
                No votes yet. Tap + Add below to start one.
              </p>
            ) : (
              <div>
                {room.polls.map((poll) => {
                  const pollSpeech = `${poll.question}. Options: ${poll.options
                    .map(
                      (o) =>
                        `${o.label}, ${o.votes} ${o.votes === 1 ? "vote" : "votes"}`
                    )
                    .join(". ")}.`;
                  return (
                    <PollCard
                      key={poll.id}
                      poll={poll}
                      selectedOptionId={myVotes[poll.id] ?? null}
                      onVote={vote}
                      easyView={easyView}
                      speechSupported={speechSupported}
                      isSpeaking={speakingId === poll.id}
                      onToggleSpeak={() => toggleSpeak(poll.id, pollSpeech)}
                    />
                  );
                })}
              </div>
            )}
          </section>

          {/* Who's bringing what */}
          <ChecklistCard
            tasks={room.tasks}
            deviceId={deviceId}
            onToggleDone={toggleTaskDone}
            onToggleClaim={toggleTaskClaim}
          />

          {isLocalPreview ? (
            <p className="text-center text-[11.5px] text-[var(--pr-ink-secondary)] pt-1">
              Local preview · Room{" "}
              <span className="font-mono tabular-nums">{room.code}</span>
            </p>
          ) : null}
        </main>

        {/* Fixed bottom thumb bar (ONLY 2 buttons) */}
        <nav
          aria-label="Room actions"
          className="fixed bottom-0 inset-x-0 z-30 px-4 pt-2.5 pr-safe-bottom pr-divider-t"
          style={{
            backgroundColor: "var(--pr-canvas)",
          }}
        >
          <div className="max-w-[430px] mx-auto grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="pr-btn-secondary rounded-[10px] px-4 inline-flex items-center justify-center gap-2 text-[15px] font-semibold"
            >
              <Plus className="w-4 h-4" strokeWidth={2.2} />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="pr-btn-primary rounded-[10px] px-4 inline-flex items-center justify-center gap-2 text-[15px] font-semibold"
            >
              <Share2 className="w-4 h-4" strokeWidth={2} />
              <span>Share</span>
            </button>
          </div>
        </nav>

        {/* Sheets */}
        <AddItemSheet
          open={addOpen}
          onClose={() => setAddOpen(false)}
          onAddPoll={addPoll}
          onAddTask={addTask}
        />

        <ShareSheet
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          room={room}
          onResetDemo={room.isDemo ? resetDemo : undefined}
        />

        <EditDetailsSheet
          open={editOpen}
          onClose={() => setEditOpen(false)}
          title={room.title}
          whereWhen={room.whereWhen}
          mapUrl={room.mapUrl}
          onSave={updateDetails}
        />

        <RenameSheet
          open={renameOpen}
          onClose={() => setRenameOpen(false)}
          currentName={guestName}
          onSave={renameGuest}
        />
      </div>
    </DesktopShell>
  );
}
