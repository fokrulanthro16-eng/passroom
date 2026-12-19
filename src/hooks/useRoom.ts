"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  clearRoomVotes,
  getOrCreateDeviceId,
  getRoomVotes,
  getStoredGuestName,
  saveGuestName,
  setRoomVote,
} from "@/lib/identity";
import {
  getRoomRepository,
  isLocalPreviewMode,
  isSelfActivity,
} from "@/lib/roomStore";
import { isValidRoomCode, normalizeRoomCode } from "@/lib/sanitize";
import type { ActivityWhisper, Room, SyncStatus } from "@/lib/types";

interface UseRoomOptions {
  code: string;
  isMirror: boolean;
  queryGuest: string | null;
}

const noopSubscribe = () => () => {};

function subscribeOnline(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function useRoom({ code, isMirror, queryGuest }: UseRoomOptions) {
  const normalizedCode = normalizeRoomCode(code);
  const validCode = isValidRoomCode(normalizedCode);

  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );

  const [roomState, setRoomState] = useState<{
    code: string;
    room: Room | null;
    loading: boolean;
    notFound: boolean;
    hasPendingWrites: boolean;
    errored: boolean;
  }>({
    code: normalizedCode,
    room: null,
    loading: validCode,
    notFound: !validCode,
    hasPendingWrites: false,
    errored: false,
  });

  const [nowMs, setNowMs] = useState<number | null>(null);
  const [guestNameOverride, setGuestNameOverride] = useState<string | null>(null);
  const [votesOverride, setVotesOverride] = useState<{
    code: string;
    votes: Record<string, string>;
  } | null>(null);
  const [whisper, setWhisper] = useState<ActivityWhisper | null>(null);

  const initialLoadRef = useRef(true);
  const lastWhisperIdRef = useRef<string | null>(null);
  const whisperTimerRef = useRef<number | null>(null);

  const deviceId = isClient ? getOrCreateDeviceId(isMirror) : "";
  const isLocalPreview = isClient ? isLocalPreviewMode() : false;
  const fallbackName = isMirror ? "Nadia" : "Daniel";
  const guestName =
    guestNameOverride ??
    (isClient ? getStoredGuestName(isMirror, queryGuest, fallbackName) : fallbackName);
  const myVotes = useMemo(() => {
    if (votesOverride && votesOverride.code === normalizedCode) {
      return votesOverride.votes;
    }
    return isClient ? getRoomVotes(isMirror, normalizedCode) : {};
  }, [isClient, isMirror, normalizedCode, votesOverride]);

  // Clock tick for countdown and expiry checks (client only)
  useEffect(() => {
    const immediate = window.setTimeout(() => setNowMs(Date.now()), 0);
    const clock = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);

    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(clock);
    };
  }, []);

  // Room subscription
  useEffect(() => {
    if (!validCode) return;

    initialLoadRef.current = true;
    lastWhisperIdRef.current = null;

    const repo = getRoomRepository();
    const unsubscribe = repo.subscribe(
      normalizedCode,
      (snapshot) => {
        if (!snapshot.exists || !snapshot.room) {
          setRoomState({
            code: normalizedCode,
            room: null,
            loading: normalizedCode === "DEMO",
            notFound: normalizedCode !== "DEMO",
            hasPendingWrites: snapshot.hasPendingWrites,
            errored: false,
          });
          return;
        }

        const nextRoom = snapshot.room;
        setRoomState({
          code: normalizedCode,
          room: nextRoom,
          loading: false,
          notFound: false,
          hasPendingWrites: snapshot.hasPendingWrites,
          errored: false,
        });

        const incoming = nextRoom.lastActivity;
        if (initialLoadRef.current) {
          initialLoadRef.current = false;
          lastWhisperIdRef.current = incoming?.id ?? null;
          return;
        }

        if (
          incoming &&
          incoming.id !== lastWhisperIdRef.current &&
          !isSelfActivity(incoming.id)
        ) {
          lastWhisperIdRef.current = incoming.id;
          setWhisper(incoming);
          if (whisperTimerRef.current) {
            window.clearTimeout(whisperTimerRef.current);
          }
          whisperTimerRef.current = window.setTimeout(() => {
            setWhisper(null);
          }, 2600);
        }
      },
      () => {
        setRoomState((prev) => ({
          ...prev,
          code: normalizedCode,
          loading: false,
          errored: true,
        }));
      }
    );

    return () => {
      unsubscribe();
      if (whisperTimerRef.current) {
        window.clearTimeout(whisperTimerRef.current);
      }
    };
  }, [normalizedCode, validCode]);

  const renameGuest = (name: string) => {
    const saved = saveGuestName(isMirror, name);
    if (saved) setGuestNameOverride(saved);
    return saved;
  };

  const vote = async (pollId: string, optionId: string) => {
    const prev = myVotes[pollId] ?? null;
    if (prev === optionId) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore unsupported vibrate
      }
    }
    const nextVotes = setRoomVote(isMirror, normalizedCode, pollId, optionId);
    setVotesOverride({ code: normalizedCode, votes: nextVotes });
    const repo = getRoomRepository();
    await repo.vote(normalizedCode, pollId, optionId, prev, guestName);
  };

  const addPoll = useCallback(
    async (question: string, options: string[]) => {
      const repo = getRoomRepository();
      await repo.addPoll(normalizedCode, question, options, guestName);
    },
    [guestName, normalizedCode]
  );

  const addTask = useCallback(
    async (label: string) => {
      const repo = getRoomRepository();
      await repo.addTask(normalizedCode, label, guestName);
    },
    [guestName, normalizedCode]
  );

  const toggleTaskDone = useCallback(
    async (taskId: string) => {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(8);
        } catch {
          // Ignore
        }
      }
      const repo = getRoomRepository();
      await repo.toggleTaskDone(normalizedCode, taskId, guestName);
    },
    [guestName, normalizedCode]
  );

  const toggleTaskClaim = useCallback(
    async (taskId: string) => {
      if (!deviceId) return;
      const repo = getRoomRepository();
      await repo.toggleTaskClaim(normalizedCode, taskId, guestName, deviceId);
    },
    [deviceId, guestName, normalizedCode]
  );

  const updateDetails = useCallback(
    async (patch: { title?: string; whereWhen: string; mapUrl: string }) => {
      const repo = getRoomRepository();
      await repo.updateDetails(normalizedCode, patch, guestName);
    },
    [guestName, normalizedCode]
  );

  const resetDemo = async () => {
    clearRoomVotes(isMirror, "DEMO");
    setVotesOverride({ code: "DEMO", votes: {} });
    const repo = getRoomRepository();
    await repo.resetDemoRoom(guestName);
  };

  const isSameRoom = roomState.code === normalizedCode;
  const room = isSameRoom ? roomState.room : null;
  const loading = validCode ? (!isSameRoom ? true : roomState.loading) : false;
  const notFound = !validCode || (isSameRoom && roomState.notFound);

  const syncStatus: SyncStatus =
    !isOnline || (isSameRoom && roomState.hasPendingWrites)
      ? "offline"
      : isSameRoom && roomState.errored
      ? "error"
      : loading && !room
      ? "connecting"
      : "live";

  const isExpired =
    room !== null &&
    !room.isDemo &&
    nowMs !== null &&
    nowMs > room.expiresAt;

  return {
    room,
    loading,
    notFound,
    isExpired,
    syncStatus,
    isOnline,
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
  };
}
