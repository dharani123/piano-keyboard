// Sheet music for Ear Training patterns (the user, 2026-11-26: staffs replace the graphs,
// to learn reading sheet music alongside). Sa = middle C (C4), so the swaras sit from the
// ledger line below the treble staff upwards. answerStaff writes every note as a quarter note
// (Identify, and Play it back without a rhythm); rhythmStaff below shows the note lengths. The swara name goes under each note, and the letter above it
// unless letters is false (the Identify choices, which show the swara names only).
// notes: from parseNotes ({ semitone, oct }); swaras: the names to print under them.
import { toStaffRows } from '../record/transcribe.js';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function answerStaff(notes, swaras, { letters = true } = {}) {
  return {
    clef: 'treble',
    items: notes.map((n, i) => ({
      n: `${NAMES[n.semitone]}${4 + n.oct}`,
      d: 'q',
      label: swaras[i],
      ...(letters && { above: NAMES[n.semitone].replace('#', '♯') }),
    })),
  };
}

// Play it back's melodious patterns with their rhythm (the user, 2026-11-26): starts = each
// note's start in beats (rhythm.js), so the staff shows the eighths, quarters, dotted quarters
// and halves that were played, in 4/4 with bar lines. Each note lasts until the next starts;
// the last one rings to the end of its bar. One row, swara names under, letters above.
export function rhythmStaff(notes, swaras, starts) {
  const events = notes.map((n, i) => {
    const end = i + 1 < notes.length ? starts[i + 1] : Math.max(starts[i] + 1, Math.floor(starts[i] / 4 + 1) * 4);
    return { start: starts[i], beats: end - starts[i], notes: [{ semitone: n.semitone, oct: n.oct }] };
  });
  const [row] = toStaffRows(events, { barsPerRow: 1000 });
  let k = 0;
  const items = row.items.map(it => (it.label ? { ...it, label: swaras[k++] } : it));
  return { clef: 'treble', time: [4, 4], items };
}
