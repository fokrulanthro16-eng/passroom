import { MAX_NAME_LEN, sanitizeText } from "./sanitize";

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function scopePrefix(isMirror: boolean): string {
  return isMirror ? "passroom:mirror" : "passroom";
}

export function getOrCreateDeviceId(isMirror: boolean): string {
  const key = `${scopePrefix(isMirror)}:device-id`;
  const existing = safeGet(key);
  if (existing && existing.length >= 6) return existing;
  const created = `${isMirror ? "m" : "d"}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
  safeSet(key, created);
  return created;
}

export function getStoredGuestName(
  isMirror: boolean,
  queryGuest: string | null,
  fallbackName: string
): string {
  const cleanQuery = queryGuest ? sanitizeText(queryGuest, MAX_NAME_LEN) : "";
  const key = `${scopePrefix(isMirror)}:guest-name`;
  const existing = safeGet(key);
  if (existing) {
    const cleanExisting = sanitizeText(existing, MAX_NAME_LEN);
    if (cleanExisting) return cleanExisting;
  }
  if (cleanQuery) {
    safeSet(key, cleanQuery);
    return cleanQuery;
  }
  return fallbackName;
}

export function saveGuestName(isMirror: boolean, name: string): string {
  const cleaned = sanitizeText(name, MAX_NAME_LEN);
  if (!cleaned) return "";
  safeSet(`${scopePrefix(isMirror)}:guest-name`, cleaned);
  return cleaned;
}

export function getRoomVotes(
  isMirror: boolean,
  code: string
): Record<string, string> {
  const raw = safeGet(`${scopePrefix(isMirror)}:votes:${code}`);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string") out[k] = v;
      }
      return out;
    }
  } catch {
    // Ignore malformed JSON
  }
  return {};
}

export function setRoomVote(
  isMirror: boolean,
  code: string,
  pollId: string,
  optionId: string
): Record<string, string> {
  const current = getRoomVotes(isMirror, code);
  const next = { ...current, [pollId]: optionId };
  safeSet(`${scopePrefix(isMirror)}:votes:${code}`, JSON.stringify(next));
  return next;
}

export function clearRoomVotes(isMirror: boolean, code: string): void {
  try {
    window.localStorage.removeItem(`${scopePrefix(isMirror)}:votes:${code}`);
  } catch {
    // Ignore
  }
}
