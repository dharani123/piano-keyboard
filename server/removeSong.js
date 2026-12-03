// Deleting a decoded song for good: cut its whole `{ id: '...', ... },` entry out of
// src/songs/library.js. Each entry there opens with "  {" and closes with "  }," on
// their own lines. Returns the new text, or null if the id isn't there exactly once.
export function removeSongEntry(text, id) {
  const marker = `id: '${id}',`;
  const at = text.indexOf(marker);
  if (at < 0 || text.indexOf(marker, at + 1) >= 0) return null;
  const start = text.lastIndexOf('\n  {\n', at);
  const end = text.indexOf('\n  },\n', at);
  if (start < 0 || end < 0) return null;
  const entry = text.slice(start, end);
  if (entry.indexOf('\n  {\n', 1) >= 0 || (entry.match(/\bid: '/g) ?? []).length !== 1) return null;
  return text.slice(0, start) + text.slice(end + '\n  },'.length);
}
