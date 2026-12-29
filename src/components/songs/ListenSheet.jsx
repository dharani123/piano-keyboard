import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import Staff from '../sheet/Staff.jsx';
import { songStaffRows, rowBars } from '../../songs/sheet.js';

// Listen mode: the song's sheet music under the piano, with a line moving along the notes as
// they play (the user, 2026-11-26: to learn sheet reading while listening). Rows of 2 bars (rowBars),
// like a paper sheet (one long sideways-scrolling line was tried and the user preferred rows,
// 2026-11-26). Click a note to play from there (onSeek). With beat null there is no line: the
// song panels show every song this way in place of the old note grid (the user, 2026-11-26).
// onStep(event, ±1): editing, a + above and − below every note (the user, 2026-12-03);
// onLength(event, ±1): square + and − under those for its length (the user, 2026-12-21)
// Long songs scroll inside the sheet with a vertical scroll bar (the user, 2026-12-04); while a
// song plays, the sheet scrolls itself to keep the current row in view.
// Each song's scroll place is kept while the page is open, so a new sheet (Stop swaps the playing
// one for the song panel's) opens where the last one was, not at the top (the user, 2026-12-16).
const scrollPlace = new Map();

// One row, redrawn only when something on it changes. A playing song updates 60 times a second, and
// redrawing every row each time made long songs stutter (Pela Pela, 36 rows: 24 frames a second;
// the user, 2026-12-24). So every prop here has to stay the same object between frames.
const SheetRow = memo(function SheetRow({ row, playhead, onSeek, onStep, onLength, onPick }) {
  return (
    <Staff
      items={row.items}
      scale={1.1}
      playhead={playhead}
      onBeatClick={onSeek && (x => onSeek(row.start + x))}
      onStep={onStep}
      onLength={onLength}
      onPick={onPick}
    />
  );
});

// The same function every render, calling the newest `fn`; undefined while there is none
function useSteady(fn) {
  const latest = useRef(fn);
  latest.current = fn;
  const steady = useCallback((...args) => latest.current?.(...args), []);
  return fn ? steady : undefined;
}

// onPick([from, to]) with picked [from, to] (beats): Delete part, where clicking notes or rests picks
// the first and last to cut, and everything between is lit (the user, 2026-12-21; rests 2026-12-24)
export default function ListenSheet({ song, beat, onSeek, onStep, onLength, onPick, picked }) {
  const plain = useMemo(() => songStaffRows(song, { barsPerRow: rowBars(song) }), [song]);
  const [lo, hi] = picked ?? [null, null];
  const rows = useMemo(() => lo === null ? plain : plain.map(row => ({
    ...row,
    items: row.items.map(it => it.span && it.span[0] > lo - 0.01 && it.span[1] < hi + 0.01 ? { ...it, hl: true } : it),
  })), [plain, lo, hi]);
  const seek = useSteady(onSeek);
  const step = useSteady(onStep);
  const length = useSteady(onLength);
  const pick = useSteady(onPick);
  const b = beat === null ? null : Math.max(0, beat);
  const found = rows.findIndex(r => b < r.end);
  const current = found === -1 ? rows.length - 1 : found;
  const box = useRef(null);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = scrollPlace.get(song.id) ?? 0;
  }, [song.id]);
  useEffect(() => {
    const el = box.current;
    const row = b !== null && el?.children[current];
    if (!row) return;
    // scroll only the sheet, not the page
    if (row.offsetTop < el.scrollTop || row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight) {
      el.scrollTo({ top: row.offsetTop, behavior: 'smooth' });
    }
  }, [current, b === null]);
  return (
    <div className="listen-sheet" ref={box} onScroll={e => scrollPlace.set(song.id, e.currentTarget.scrollTop)}>
      {rows.map((row, i) => (
        <SheetRow
          key={i}
          row={row}
          playhead={b !== null && i === current ? Math.min(b, row.end) - row.start : null}
          onSeek={seek}
          onStep={step}
          onLength={length}
          onPick={pick}
        />
      ))}
    </div>
  );
}
