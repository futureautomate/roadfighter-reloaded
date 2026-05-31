// ============================================================================
//  highScores.js — tiny localStorage-backed top-5 score table.
// ----------------------------------------------------------------------------
//  Each entry is { score, distance, stage, date }. We keep the list sorted by
//  score desc, trimmed to MAX_SCORES. All access goes through these helpers
//  so the storage key + format live in one place.
// ============================================================================

const STORAGE_KEY = 'roadfighter:highscores:v1';
const MAX_SCORES = 5;

// Pull the current saved list. Returns [] on first run / parse error.
export function loadHighScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_e) {
    return []; // corrupt or storage disabled → start fresh
  }
}

// Add a run to the table and persist. Returns the new full sorted list AND
// the 0-based rank of the new entry (or -1 if it didn't make the cut), so the
// caller can highlight it in the UI.
export function saveHighScore({ score, distance = 0, stage = 1 }) {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const entry = { score, distance, stage, date: today };
  const list = loadHighScores();
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const trimmed = list.slice(0, MAX_SCORES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (_e) {
    /* storage disabled — score still reported but not persisted */
  }
  const rank = trimmed.indexOf(entry);
  return { list: trimmed, rank };
}
