import type { Room, StarterKind, StarterTemplate } from "./types";

export const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
export const MAX_TITLE_LEN = 80;
export const MAX_WHERE_WHEN_LEN = 140;
export const MAX_MAP_URL_LEN = 400;
export const MAX_NAME_LEN = 32;
export const MAX_POLL_QUESTION_LEN = 100;
export const MAX_OPTION_LEN = 60;
export const MAX_TASK_LEN = 90;

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    kind: "dinner",
    label: "Dinner",
    title: "Friday dinner",
    whereWhen: "Corner Bistro · Tonight, 7:30 PM",
    defaultPoll: {
      question: "What are we eating?",
      options: ["Jollof & grilled chicken", "Wood-fired pizza", "Noodle bowls"],
    },
    defaultTasks: ["Confirm table headcount", "Bring cold water"],
  },
  {
    kind: "meetup",
    label: "Meetup",
    title: "Saturday coffee catch-up",
    whereWhen: "Station Roasters · Sat, 10:30 AM",
    defaultPoll: {
      question: "Which time works?",
      options: ["10:00 AM", "10:30 AM", "11:15 AM"],
    },
    defaultTasks: ["Grab a window table", "Share street parking note"],
  },
  {
    kind: "trip",
    label: "Trip",
    title: "Sunday day trip",
    whereWhen: "North Ferry Pier · Sun, 8:00 AM",
    defaultPoll: {
      question: "How are we travelling?",
      options: ["Two cars", "Morning train", "Shared van"],
    },
    defaultTasks: ["Pack snacks for the ride", "Bring phone power bank"],
  },
  {
    kind: "family",
    label: "Family",
    title: "Sunday family lunch",
    whereWhen: "Home kitchen · Sun, 1:00 PM",
    defaultPoll: {
      question: "Main dish?",
      options: ["Rice & stew", "Roast chicken", "Pasta bake"],
    },
    defaultTasks: ["Pick up fruit & drinks", "Bring folding chairs"],
  },
];

export function sanitizeText(value: string, maxLen: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function sanitizeMapUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_MAP_URL_LEN);
  if (!trimmed) return "";

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:")
  ) {
    return "";
  }

  let candidate = trimmed;
  if (lower.startsWith("http://")) {
    candidate = "https://" + trimmed.slice(7);
  } else if (!lower.startsWith("https://")) {
    // Only auto-prefix when it looks like a domain/link
    if (trimmed.includes(".") && !trimmed.includes(" ")) {
      candidate = "https://" + trimmed;
    } else {
      return "";
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") return "";
    return parsed.toString().slice(0, MAX_MAP_URL_LEN);
  } catch {
    return "";
  }
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (cleaned === "DEMO") return "DEMO";
  if (/^\d{4}$/.test(cleaned)) return cleaned;
  return cleaned;
}

export function isValidRoomCode(code: string): boolean {
  return code === "DEMO" || /^\d{4}$/.test(code);
}

export function generateRoomCode(): string {
  const n = Math.floor(1000 + Math.random() * 9000);
  return String(n);
}

export function createShortId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36).slice(-4);
  return `${prefix}-${stamp}${rand}`;
}

export function getFirstName(name: string): string {
  const cleaned = sanitizeText(name, MAX_NAME_LEN);
  if (!cleaned) return "Guest";
  return cleaned.split(" ")[0].slice(0, 18);
}

export function formatCountdown(
  expiresAt: number,
  now: number,
  isDemo: boolean
): { label: string; isUrgent: boolean; isExpired: boolean } {
  if (isDemo) {
    return { label: "Demo room", isUrgent: false, isExpired: false };
  }
  const diff = expiresAt - now;
  if (diff <= 0) {
    return { label: "Expired", isUrgent: true, isExpired: true };
  }
  const totalMinutes = Math.floor(diff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 1) {
    return {
      label: `${hours}h ${String(minutes).padStart(2, "0")}m left`,
      isUrgent: hours < 2,
      isExpired: false,
    };
  }
  if (minutes >= 1) {
    return {
      label: `${minutes}m left`,
      isUrgent: true,
      isExpired: false,
    };
  }
  return { label: "< 1m left", isUrgent: true, isExpired: false };
}

export function getStarterTemplate(kind: StarterKind | null | undefined): StarterTemplate | null {
  if (!kind) return null;
  return STARTER_TEMPLATES.find((t) => t.kind === kind) ?? null;
}

export function getDemoRoomSeed(baseTimestamp = Date.now()): Room {
  return {
    code: "DEMO",
    title: "Friday Dinner Plan",
    whereWhen: "Corner Bistro · Tonight, 7:30 PM",
    mapUrl: "https://maps.google.com/?q=Corner+Bistro",
    createdAt: baseTimestamp,
    expiresAt: baseTimestamp + 365 * TWENTY_FOUR_HOURS_MS,
    isDemo: true,
    updatedAt: baseTimestamp,
    lastActivity: null,
    polls: [
      {
        id: "poll-food",
        question: "Main food order?",
        createdAt: baseTimestamp,
        options: [
          { id: "opt-jollof", label: "Jollof & grilled chicken", votes: 4 },
          { id: "opt-pizza", label: "Wood-fired pizza", votes: 2 },
          { id: "opt-biryani", label: "Biryani platter", votes: 3 },
        ],
      },
      {
        id: "poll-time",
        question: "Meetup time?",
        createdAt: baseTimestamp + 1,
        options: [
          { id: "opt-700", label: "7:00 PM", votes: 2 },
          { id: "opt-730", label: "7:30 PM", votes: 5 },
          { id: "opt-800", label: "8:00 PM", votes: 1 },
        ],
      },
    ],
    tasks: [
      {
        id: "task-table",
        label: "Reserve a table for 6",
        done: true,
        claimedBy: "Tunde",
        claimedById: "seed-tunde",
        createdAt: baseTimestamp,
      },
      {
        id: "task-water",
        label: "Bring cold water & ice",
        done: false,
        claimedBy: "Nadia",
        claimedById: "seed-nadia",
        createdAt: baseTimestamp + 1,
      },
      {
        id: "task-dessert",
        label: "Pick up dessert on the way",
        done: false,
        claimedBy: null,
        claimedById: null,
        createdAt: baseTimestamp + 2,
      },
      {
        id: "task-parking",
        label: "Share parking pin",
        done: false,
        claimedBy: null,
        claimedById: null,
        createdAt: baseTimestamp + 3,
      },
    ],
  };
}

export function buildSummaryText(room: Room, shareUrl: string): string {
  const lines: string[] = [];
  lines.push(`${room.title} (Room ${room.code})`);
  if (room.whereWhen) {
    lines.push(`Where & when: ${room.whereWhen}`);
  }
  if (room.mapUrl) {
    lines.push(`Map: ${room.mapUrl}`);
  }

  if (room.polls.length > 0) {
    lines.push("");
    lines.push("Quick votes:");
    for (const poll of room.polls) {
      const sorted = [...poll.options].sort((a, b) => b.votes - a.votes);
      const top = sorted[0];
      const total = poll.options.reduce((sum, o) => sum + o.votes, 0);
      if (top && top.votes > 0) {
        lines.push(`- ${poll.question} Leading: ${top.label} (${top.votes}/${total})`);
      } else {
        lines.push(`- ${poll.question} No votes yet`);
      }
    }
  }

  if (room.tasks.length > 0) {
    lines.push("");
    const doneCount = room.tasks.filter((t) => t.done).length;
    lines.push(`Bringing (${doneCount}/${room.tasks.length} ready):`);
    for (const task of room.tasks) {
      const status = task.done ? "[x]" : "[ ]";
      const owner = task.claimedBy ? ` - ${task.claimedBy}` : " - unclaimed";
      lines.push(`${status} ${task.label}${owner}`);
    }
  }

  if (shareUrl) {
    lines.push("");
    lines.push(`Open room: ${shareUrl}`);
  }
  return lines.join("\n");
}
