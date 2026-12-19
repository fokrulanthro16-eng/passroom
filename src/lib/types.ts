export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  createdAt: number;
}

export interface TaskItem {
  id: string;
  label: string;
  done: boolean;
  claimedBy: string | null;
  claimedById: string | null;
  createdAt: number;
}

export interface ActivityWhisper {
  id: string;
  text: string;
  actor: string;
  at: number;
}

export interface Room {
  code: string;
  title: string;
  whereWhen: string;
  mapUrl: string;
  createdAt: number;
  expiresAt: number;
  isDemo: boolean;
  polls: Poll[];
  tasks: TaskItem[];
  updatedAt: number;
  lastActivity: ActivityWhisper | null;
}

export type SyncStatus = "connecting" | "live" | "offline" | "error";

export interface RoomSnapshot {
  room: Room | null;
  exists: boolean;
  fromCache: boolean;
  hasPendingWrites: boolean;
}

export interface CreateRoomInput {
  title: string;
  whereWhen: string;
  creatorName: string;
  starterKind?: StarterKind | null;
}

export type StarterKind = "dinner" | "meetup" | "trip" | "family";

export interface StarterTemplate {
  kind: StarterKind;
  label: string;
  title: string;
  whereWhen: string;
  defaultPoll: {
    question: string;
    options: string[];
  };
  defaultTasks: string[];
}

export interface RoomRepository {
  readonly mode: "firebase" | "local";
  subscribe: (
    code: string,
    onData: (snapshot: RoomSnapshot) => void,
    onError: (err: Error) => void
  ) => () => void;
  roomExists: (code: string) => Promise<boolean>;
  createRoom: (input: CreateRoomInput) => Promise<Room>;
  updateDetails: (
    code: string,
    patch: { title?: string; whereWhen: string; mapUrl: string },
    actorName: string
  ) => Promise<void>;
  vote: (
    code: string,
    pollId: string,
    optionId: string,
    prevOptionId: string | null,
    actorName: string
  ) => Promise<void>;
  addPoll: (
    code: string,
    question: string,
    options: string[],
    actorName: string
  ) => Promise<void>;
  addTask: (code: string, label: string, actorName: string) => Promise<void>;
  toggleTaskDone: (
    code: string,
    taskId: string,
    actorName: string
  ) => Promise<void>;
  toggleTaskClaim: (
    code: string,
    taskId: string,
    actorName: string,
    actorId: string
  ) => Promise<void>;
  resetDemoRoom: (actorName: string) => Promise<void>;
}
