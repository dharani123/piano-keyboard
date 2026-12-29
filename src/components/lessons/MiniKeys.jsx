import { bySemitone, SEMITONES } from '../../data/keymap.js';
import { noteColourVars } from '../../data/colours.js';

const W = 34;
const H = 104;
const BW = 22;
const BH = 64;

const isWhite = s => bySemitone[((s % 12) + 12) % 12].type === 'white';

// One-octave diagram of a real piano with some notes marked; marking 'C+' adds the high C.
// With `from` (a note name, e.g. 'G') it runs left to right from that note up to the same
// note an octave higher, so a scale reads in order from its root instead of wrapping at C.
export default function MiniKeys({ mark = [], labels = {}, from }) {
  let lo = 0;
  // marks past C+ ('E+', the user, 2026-12-14) carry the picture on into the next octave
  let hi = Math.max(11, ...mark.map(x => SEMITONES[x.replace(/\+/g, '')] + 12 * (x.match(/\+/g)?.length ?? 0)));
  if (from != null) {
    lo = SEMITONES[from];
    hi = lo + 12;
  }
  // a black key at either end needs its white neighbour so it has somewhere to sit
  if (!isWhite(lo)) lo -= 1;
  if (!isWhite(hi)) hi += 1;

  const keys = [];
  let whiteCount = 0;
  for (let s = lo; s <= hi; s++) {
    const k = bySemitone[s % 12];
    const note = from == null && s >= 12 ? k.note + '+' : k.note;
    if (k.type === 'white') keys.push({ ...k, s, note, index: whiteCount++ });
    else keys.push({ ...k, s, note, after: whiteCount - 1 });
  }
  const whites = keys.filter(k => k.type === 'white');
  const blacks = keys.filter(k => k.type === 'black');
  const isMarked = k => mark.includes(k.note);
  const label = k => labels[k.note] ?? (isMarked(k) ? k.note.replace('#', '♯') : null);

  return (
    <svg className="minikeys" viewBox={`0 0 ${W * whites.length + 2} ${H + 2}`} role="img" aria-label={`Keyboard with ${mark.join(', ')} marked`}>
      {whites.map(k => (
        <g key={k.s}>
          <rect style={noteColourVars(k.semitone)} x={1 + k.index * W} y={1} width={W - 2} height={H} rx={3} className={'mk-white' + (isMarked(k) ? ' marked' : '')} />
          {label(k) && <text x={1 + k.index * W + (W - 2) / 2} y={H - 8} className="mk-label">{label(k)}</text>}
        </g>
      ))}
      {blacks.map(k => {
        const x = 1 + (k.after + 1) * W - BW / 2 - 1;
        const text = label(k);
        return (
          <g key={k.s}>
            <rect style={noteColourVars(k.semitone)} x={x} y={1} width={BW} height={BH} rx={2} className={'mk-black' + (isMarked(k) ? ' marked' : '')} />
            {text && text.split(' ').map((t, j, all) => (
              <text key={j} x={x + BW / 2} y={BH - 6 - (all.length - 1 - j) * 11} className="mk-label mk-label-black">{t}</text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
