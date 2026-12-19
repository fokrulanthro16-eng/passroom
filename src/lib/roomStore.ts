import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import { getClientDb, isFirebaseConfigured } from "./firebase";
import {
  createShortId,
  generateRoomCode,
  getDemoRoomSeed,
  getFirstName,
  getStarterTemplate,
  MAX_MAP_URL_LEN,
  MAX_OPTION_LEN,
  MAX_POLL_QUESTION_LEN,
  MAX_TASK_LEN,
  MAX_TITLE_LEN,
  MAX_WHERE_WHEN_LEN,
  normalizeRoomCode,
  sanitizeMapUrl,
  sanitizeText,
  TWENTY_FOUR_HOURS_MS,
} from "./sanitize";
import type {
  ActivityWhisper,
  CreateRoomInput,
  Poll,
  Room,
  RoomRepository,
  RoomSnapshot,
  TaskItem,
} from "./types";

const LOCAL_ROOMS_KEY = "passroom:rooms:v1";
const CHANNEL_NAME = "passroom-sync";

// Per-realm (per-tab / per-iframe) set of activity IDs initiated by this device
// so the originating phone never shows its own whisper toast.
const selfActivityIds = new Set<string>();

export function isSelfActivity(activityId: string | null | undefined): boolean {
  if (!activityId) return false;
  return selfActivityIds.has(activityId);
}

function makeActivity(actorName: string, text: string): ActivityWhisper {
  const id = createShortId("act");
  selfActivityIds.add(id);
  if (selfActivityIds.size > 100) {
    const first = selfActivityIds.values().next().value;
    if (first) selfActivityIds.delete(first);
  }
  return {
    id,
    actor: getFirstName(actorName),
    text: sanitizeText(text, 140),
    at: Date.now(),
  };
}

function buildNewRoom(code: string, input: CreateRoomInput): Room {
  const now = Date.now();
  const template = getStarterTemplate(input.starterKind);
  const title =
    sanitizeText(input.title, MAX_TITLE_LEN) || template?.title || "Quick plan";
  const whereWhen = sanitizeText(input.whereWhen, MAX_WHERE_WHEN_LEN);

  const polls: Poll[] = template
    ? [
        {
          id: createShortId("poll"),
          question: template.defaultPoll.question,
          createdAt: now,
          options: template.defaultPoll.options.map((label) => ({
            id: createShortId("opt"),
            label,
            votes: 0,
          })),
        },
      ]
    : [];

  const tasks: TaskItem[] = template
    ? template.defaultTasks.map((label, idx) => ({
        id: createShortId("task"),
        label,
        done: false,
        claimedBy: null,
        claimedById: null,
        createdAt: now + idx,
      }))
    : [];

  return {
    code,
    title,
    whereWhen,
    mapUrl: "",
    createdAt: now,
    expiresAt: now + TWENTY_FOUR_HOURS_MS,
    isDemo: false,
    polls,
    tasks,
    updatedAt: now,
    lastActivity: makeActivity(input.creatorName || "Host", `${getFirstName(input.creatorName || "Host")} started this room`),
  };
}

function coerceRoom(raw: unknown, code: string): Room | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<Room>;
  if (typeof r.title !== "string" || !Array.isArray(r.polls) || !Array.isArray(r.tasks)) {
    return null;
  }
  return {
    code: typeof r.code === "string" ? r.code : code,
    title: r.title,
    whereWhen: typeof r.whereWhen === "string" ? r.whereWhen : "",
    mapUrl: typeof r.mapUrl === "string" ? r.mapUrl : "",
    createdAt: typeof r.createdAt === "number" ? r.createdAt : Date.now(),
    expiresAt: typeof r.expiresAt === "number" ? r.expiresAt : Date.now() + TWENTY_FOUR_HOURS_MS,
    isDemo: Boolean(r.isDemo),
    polls: r.polls,
    tasks: r.tasks,
    updatedAt: typeof r.updatedAt === "number" ? r.updatedAt : Date.now(),
    lastActivity:
      r.lastActivity &&
      typeof r.lastActivity === "object" &&
      typeof r.lastActivity.id === "string"
        ? r.lastActivity
        : null,
  };
}

function applyVoteMutation(
  room: Room,
  pollId: string,
  optionId: string,
  prevOptionId: string | null,
  actorName: string
): Room {
  let chosenLabel = "";
  const polls = room.polls.map((poll) => {
    if (poll.id !== pollId) return poll;
    if (prevOptionId === optionId) return poll;
    const options = poll.options.map((opt) => {
      if (opt.id === optionId) {
        chosenLabel = opt.label;
        return { ...opt, votes: opt.votes + 1 };
      }
      if (prevOptionId && opt.id === prevOptionId) {
        return { ...opt, votes: Math.max(0, opt.votes - 1) };
      }
      return opt;
    });
    return { ...poll, options };
  });

  if (!chosenLabel) return room;
  const first = getFirstName(actorName);
  return {
    ...room,
    polls,
    updatedAt: Date.now(),
    lastActivity: makeActivity(first, `${first} voted for ${chosenLabel}`),
  };
}

function applyAddPollMutation(
  room: Room,
  question: string,
  options: string[],
  actorName: string
): Room {
  const cleanQuestion = sanitizeText(question, MAX_POLL_QUESTION_LEN);
  const cleanOptions = options
    .map((o) => sanitizeText(o, MAX_OPTION_LEN))
    .filter((o) => o.length > 0)
    .slice(0, 6);

  if (!cleanQuestion || cleanOptions.length < 2) return room;
  const first = getFirstName(actorName);
  const nextPoll: Poll = {
    id: createShortId("poll"),
    question: cleanQuestion,
    createdAt: Date.now(),
    options: cleanOptions.map((label) => ({
      id: createShortId("opt"),
      label,
      votes: 0,
    })),
  };
  return {
    ...room,
    polls: [...room.polls.slice(0, 19), nextPoll],
    updatedAt: Date.now(),
    lastActivity: makeActivity(first, `${first} added vote: ${cleanQuestion}`),
  };
}

function applyAddTaskMutation(
  room: Room,
  label: string,
  actorName: string
): Room {
  const cleanLabel = sanitizeText(label, MAX_TASK_LEN);
  if (!cleanLabel) return room;
  const first = getFirstName(actorName);
  const nextTask: TaskItem = {
    id: createShortId("task"),
    label: cleanLabel,
    done: false,
    claimedBy: null,
    claimedById: null,
    createdAt: Date.now(),
  };
  return {
    ...room,
    tasks: [...room.tasks.slice(0, 39), nextTask],
    updatedAt: Date.now(),
    lastActivity: makeActivity(first, `${first} added ${cleanLabel}`),
  };
}

function applyToggleTaskDoneMutation(
  room: Room,
  taskId: string,
  actorName: string
): Room {
  let targetLabel = "";
  let nowDone = false;
  const tasks = room.tasks.map((task) => {
    if (task.id !== taskId) return task;
    targetLabel = task.label;
    nowDone = !task.done;
    return { ...task, done: nowDone };
  });
  if (!targetLabel) return room;
  const first = getFirstName(actorName);
  return {
    ...room,
    tasks,
    updatedAt: Date.now(),
    lastActivity: makeActivity(
      first,
      nowDone ? `${first} ticked off ${targetLabel}` : `${first} reopened ${targetLabel}`
    ),
  };
}

function applyToggleTaskClaimMutation(
  room: Room,
  taskId: string,
  actorName: string,
  actorId: string
): Room {
  let targetLabel = "";
  let claimed = false;
  const first = getFirstName(actorName);
  const tasks = room.tasks.map((task) => {
    if (task.id !== taskId) return task;
    targetLabel = task.label;
    if (task.claimedById === actorId) {
      claimed = false;
      return { ...task, claimedBy: null, claimedById: null };
    }
    claimed = true;
    return { ...task, claimedBy: first, claimedById: actorId };
  });
  if (!targetLabel) return room;
  return {
    ...room,
    tasks,
    updatedAt: Date.now(),
    lastActivity: makeActivity(
      first,
      claimed ? `${first} claimed ${targetLabel}` : `${first} released ${targetLabel}`
    ),
  };
}

function applyUpdateDetailsMutation(
  room: Room,
  patch: { title?: string; whereWhen: string; mapUrl: string },
  actorName: string
): Room {
  const first = getFirstName(actorName);
  const nextTitle =
    patch.title !== undefined
      ? sanitizeText(patch.title, MAX_TITLE_LEN) || room.title
      : room.title;
  const nextWhereWhen = sanitizeText(patch.whereWhen, MAX_WHERE_WHEN_LEN);
  const nextMapUrl = sanitizeMapUrl(patch.mapUrl).slice(0, MAX_MAP_URL_LEN);

  return {
    ...room,
    title: nextTitle,
    whereWhen: nextWhereWhen,
    mapUrl: nextMapUrl,
    updatedAt: Date.now(),
    lastActivity: makeActivity(first, `${first} updated where & when`),
  };
}

/* -------------------------------------------------------------------------- */
/* Local BroadcastChannel + localStorage adapter (zero-crash preview fallback) */
/* -------------------------------------------------------------------------- */

function createLocalBroadcastAdapter(): RoomRepository {
  const memoryFallback = new Map<string, Room>();
  const listeners = new Map<string, Set<(snapshot: RoomSnapshot) => void>>();
  let channel: BroadcastChannel | null = null;
  let storageBound = false;

  function readAll(): Record<string, Room> {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(LOCAL_ROOMS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, Room>;
      }
    } catch {
      // Fallback to in-memory map
      const out: Record<string, Room> = {};
      memoryFallback.forEach((v, k) => {
        out[k] = v;
      });
      return out;
    }
    return {};
  }

  function writeRoom(room: Room): void {
    memoryFallback.set(room.code, room);
    if (typeof window === "undefined") return;
    try {
      const all = readAll();
      all[room.code] = room;
      window.localStorage.setItem(LOCAL_ROOMS_KEY, JSON.stringify(all));
    } catch {
      // Ignore quota errors
    }
  }

  function readRoom(code: string): Room | null {
    const normalized = normalizeRoomCode(code);
    const all = readAll();
    const fromStorage = coerceRoom(all[normalized], normalized);
    if (fromStorage) return fromStorage;
    return memoryFallback.get(normalized) ?? null;
  }

  function emit(code: string): void {
    const room = readRoom(code);
    const subs = listeners.get(code);
    if (!subs) return;
    const snap: RoomSnapshot = {
      room,
      exists: Boolean(room),
      fromCache: false,
      hasPendingWrites: false,
    };
    subs.forEach((cb) => cb(snap));
  }

  function broadcast(code: string): void {
    emit(code);
    if (channel) {
      try {
        channel.postMessage({ type: "room-updated", code });
      } catch {
        // Ignore closed channel errors
      }
    }
  }

  function ensureBindings(): void {
    if (typeof window === "undefined") return;
    if (!channel && typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = (evt: MessageEvent<{ type?: string; code?: string }>) => {
          if (evt.data?.type === "room-updated" && evt.data.code) {
            emit(evt.data.code);
          }
        };
      } catch {
        channel = null;
      }
    }
    if (!storageBound) {
      storageBound = true;
      window.addEventListener("storage", (evt: StorageEvent) => {
        if (evt.key === LOCAL_ROOMS_KEY) {
          listeners.forEach((_, code) => emit(code));
        }
      });
    }
  }

  function ensureDemoSeed(): Room {
    const existing = readRoom("DEMO");
    if (existing) return existing;
    const seed = getDemoRoomSeed();
    writeRoom(seed);
    return seed;
  }

  function mutate(code: string, updater: (room: Room) => Room): void {
    const normalized = normalizeRoomCode(code);
    const current = normalized === "DEMO" ? ensureDemoSeed() : readRoom(normalized);
    if (!current) return;
    const next = updater(current);
    writeRoom(next);
    broadcast(normalized);
  }

  return {
    mode: "local",
    subscribe(code, onData) {
      ensureBindings();
      const normalized = normalizeRoomCode(code);
      if (normalized === "DEMO") {
        ensureDemoSeed();
      }
      if (!listeners.has(normalized)) {
        listeners.set(normalized, new Set());
      }
      listeners.get(normalized)!.add(onData);
      const room = readRoom(normalized);
      onData({
        room,
        exists: Boolean(room),
        fromCache: false,
        hasPendingWrites: false,
      });

      return () => {
        const set = listeners.get(normalized);
        if (set) {
          set.delete(onData);
          if (set.size === 0) listeners.delete(normalized);
        }
      };
    },
    async roomExists(code) {
      const normalized = normalizeRoomCode(code);
      if (normalized === "DEMO") return true;
      return Boolean(readRoom(normalized));
    },
    async createRoom(input) {
      ensureBindings();
      let code = generateRoomCode();
      for (let i = 0; i < 12; i++) {
        if (!readRoom(code)) break;
        code = generateRoomCode();
      }
      const room = buildNewRoom(code, input);
      writeRoom(room);
      broadcast(code);
      return room;
    },
    async updateDetails(code, patch, actorName) {
      mutate(code, (room) => applyUpdateDetailsMutation(room, patch, actorName));
    },
    async vote(code, pollId, optionId, prevOptionId, actorName) {
      mutate(code, (room) =>
        applyVoteMutation(room, pollId, optionId, prevOptionId, actorName)
      );
    },
    async addPoll(code, question, options, actorName) {
      mutate(code, (room) => applyAddPollMutation(room, question, options, actorName));
    },
    async addTask(code, label, actorName) {
      mutate(code, (room) => applyAddTaskMutation(room, label, actorName));
    },
    async toggleTaskDone(code, taskId, actorName) {
      mutate(code, (room) => applyToggleTaskDoneMutation(room, taskId, actorName));
    },
    async toggleTaskClaim(code, taskId, actorName, actorId) {
      mutate(code, (room) =>
        applyToggleTaskClaimMutation(room, taskId, actorName, actorId)
      );
    },
    async resetDemoRoom(actorName) {
      const current = ensureDemoSeed();
      const fresh = getDemoRoomSeed();
      const resetRoom: Room = {
        ...fresh,
        createdAt: current.createdAt,
        expiresAt: current.expiresAt,
        isDemo: true,
        code: "DEMO",
        updatedAt: Date.now(),
        lastActivity: makeActivity(actorName, `${getFirstName(actorName)} reset the demo room`),
      };
      writeRoom(resetRoom);
      broadcast("DEMO");
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Firebase Firestore Spark adapter (atomic transactions + offline cache)      */
/* -------------------------------------------------------------------------- */

function createFirestoreAdapter(db: Firestore): RoomRepository {
  let demoSeedPromise: Promise<void> | null = null;
  const latestRoomCache = new Map<string, Room>();

  async function ensureDemoRoom(): Promise<void> {
    if (demoSeedPromise) return demoSeedPromise;
    demoSeedPromise = (async () => {
      const ref = doc(db, "rooms", "DEMO");
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, getDemoRoomSeed());
        }
      } catch {
        // Offline on first open: subscriber will retry when online
      } finally {
        demoSeedPromise = null;
      }
    })();
    return demoSeedPromise;
  }

  function queueOfflineWrite(
    normalized: string,
    updater: (room: Room) => Room
  ): void {
    const cached =
      latestRoomCache.get(normalized) ??
      (normalized === "DEMO" ? getDemoRoomSeed() : null);
    if (!cached) return;
    const next = updater(cached);
    latestRoomCache.set(normalized, next);
    const ref = doc(db, "rooms", normalized);
    // In Firestore persistentLocalCache, setDoc queues locally and fires
    // onSnapshot immediately (with hasPendingWrites: true); its promise only
    // resolves once the server acknowledges, so do not block offline taps.
    void setDoc(ref, next).catch(() => {
      // Queued writes retry automatically on reconnect
    });
  }

  async function transact(
    code: string,
    updater: (room: Room) => Room
  ): Promise<void> {
    const normalized = normalizeRoomCode(code);
    const ref = doc(db, "rooms", normalized);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      queueOfflineWrite(normalized, updater);
      return;
    }

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        let current: Room | null = snap.exists()
          ? coerceRoom(snap.data(), normalized)
          : null;
        if (!current && normalized === "DEMO") {
          current = getDemoRoomSeed();
        }
        if (!current) return;
        const next = updater(current);
        latestRoomCache.set(normalized, next);
        tx.set(ref, next);
      });
    } catch (err) {
      const codeStr =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (
        codeStr === "unavailable" ||
        (typeof navigator !== "undefined" && !navigator.onLine)
      ) {
        queueOfflineWrite(normalized, updater);
        return;
      }
      throw err;
    }
  }

  return {
    mode: "firebase",
    subscribe(code, onData, onError) {
      const normalized = normalizeRoomCode(code);
      const ref = doc(db, "rooms", normalized);
      if (normalized === "DEMO") {
        void ensureDemoRoom();
      }

      return onSnapshot(
        ref,
        { includeMetadataChanges: true },
        (snap) => {
          if (!snap.exists()) {
            if (normalized === "DEMO" && !snap.metadata.fromCache) {
              void ensureDemoRoom();
            }
            onData({
              room: null,
              exists: false,
              fromCache: snap.metadata.fromCache,
              hasPendingWrites: snap.metadata.hasPendingWrites,
            });
            return;
          }
          const room = coerceRoom(snap.data(), normalized);
          if (room) {
            latestRoomCache.set(normalized, room);
          }
          onData({
            room,
            exists: Boolean(room),
            fromCache: snap.metadata.fromCache,
            hasPendingWrites: snap.metadata.hasPendingWrites,
          });
        },
        (err) => {
          onError(err instanceof Error ? err : new Error("Failed to sync room"));
        }
      );
    },
    async roomExists(code) {
      const normalized = normalizeRoomCode(code);
      if (normalized === "DEMO") return true;
      const ref = doc(db, "rooms", normalized);
      const snap = await getDoc(ref);
      return snap.exists();
    },
    async createRoom(input) {
      let room: Room | null = null;
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = generateRoomCode();
        const ref = doc(db, "rooms", candidate);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          room = buildNewRoom(candidate, input);
          await setDoc(ref, room);
          break;
        }
      }
      if (!room) {
        const fallback = generateRoomCode();
        room = buildNewRoom(fallback, input);
        await setDoc(doc(db, "rooms", fallback), room);
      }
      return room;
    },
    async updateDetails(code, patch, actorName) {
      await transact(code, (room) =>
        applyUpdateDetailsMutation(room, patch, actorName)
      );
    },
    async vote(code, pollId, optionId, prevOptionId, actorName) {
      await transact(code, (room) =>
        applyVoteMutation(room, pollId, optionId, prevOptionId, actorName)
      );
    },
    async addPoll(code, question, options, actorName) {
      await transact(code, (room) =>
        applyAddPollMutation(room, question, options, actorName)
      );
    },
    async addTask(code, label, actorName) {
      await transact(code, (room) => applyAddTaskMutation(room, label, actorName));
    },
    async toggleTaskDone(code, taskId, actorName) {
      await transact(code, (room) =>
        applyToggleTaskDoneMutation(room, taskId, actorName)
      );
    },
    async toggleTaskClaim(code, taskId, actorName, actorId) {
      await transact(code, (room) =>
        applyToggleTaskClaimMutation(room, taskId, actorName, actorId)
      );
    },
    async resetDemoRoom(actorName) {
      await transact("DEMO", (current) => {
        const fresh = getDemoRoomSeed();
        return {
          ...fresh,
          createdAt: current.createdAt,
          expiresAt: current.expiresAt,
          isDemo: true,
          code: "DEMO",
          updatedAt: Date.now(),
          lastActivity: makeActivity(actorName, `${getFirstName(actorName)} reset the demo room`),
        };
      });
    },
  };
}

let singletonRepo: RoomRepository | null = null;

export function getRoomRepository(): RoomRepository {
  if (singletonRepo) return singletonRepo;
  if (typeof window !== "undefined" && isFirebaseConfigured()) {
    const db = getClientDb();
    if (db) {
      singletonRepo = createFirestoreAdapter(db);
      return singletonRepo;
    }
  }
  singletonRepo = createLocalBroadcastAdapter();
  return singletonRepo;
}

export function isLocalPreviewMode(): boolean {
  return !isFirebaseConfigured();
}
