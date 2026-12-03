import { useMemo } from 'react';
import Staff from '../sheet/Staff.jsx';
import { songStaffRows } from '../../songs/sheet.js';

// Listen mode: the song's sheet music under the piano, with a line moving along the notes as
// they play (the user, 2026-11-26: to learn sheet reading while listening). Rows of 4 bars,
// like a paper sheet (one long sideways-scrolling line was tried and the user preferred rows,
// 2026-11-26). Click a note to play from there (onSeek). With beat null there is no line: the
// song panels show every song this way in place of the old note grid (the user, 2026-11-26).
// onStep(event, ±1): editing, a + above and − below every note (the user, 2026-12-03)
export default function ListenSheet({ song, beat, onSeek, onStep }) {
  // a talam cycle is 8 beats, so Carnatic rows hold 2 bars (16 beats, like 4 bars of 4/4)
  const rows = useMemo(() => songStaffRows(song, { barsPerRow: song.talam?.beats >= 6 ? 2 : 4 }), [song]);
  const b = beat === null ? null : Math.max(0, beat);
  const found = rows.findIndex(r => b < r.end);
  const current = found === -1 ? rows.length - 1 : found;
  return (
    <div className="listen-sheet">
      {rows.map((row, i) => (
        <Staff
          key={i}
          items={row.items}
          scale={1.1}
          playhead={b !== null && i === current ? Math.min(b, row.end) - row.start : null}
          onBeatClick={onSeek && (x => onSeek(row.start + x))}
          onStep={onStep}
        />
      ))}
    </div>
  );
}
