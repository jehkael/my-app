import type { ChallengeResult } from "./types";

const STORAGE_KEY = "speaking_history_v1";

export function saveHistory(results: ChallengeResult[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
  } catch (e) {
    console.error("saveHistory error", e);
  }
}

export function loadHistory(): ChallengeResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error("loadHistory error", e);
    return [];
  }
}