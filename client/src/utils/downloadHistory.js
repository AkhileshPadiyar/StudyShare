const STORAGE_KEY = "studyshare_downloaded_notes_v1";

function readArray() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((x) => String(x));
  } catch {
    return [];
  }
}

export function getDownloadedNoteIds() {
  return new Set(readArray());
}

export function isDownloaded(noteId) {
  if (noteId == null) return false;
  const id = String(noteId);
  return readArray().includes(id);
}

export function markDownloaded(noteId) {
  if (noteId == null) return;
  const id = String(noteId);
  const arr = readArray();
  if (arr.includes(id)) return;
  arr.push(id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}

