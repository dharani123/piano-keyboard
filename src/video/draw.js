// Draws one frame of the falling-notes video on a 1920x1080 canvas (or the 1080x1920 reel, `frame`): notes in black
// and white with their note names, falling onto a piano drawn like the app's Big one, no title.
// notes: [{ midi, key, start, dur }] in seconds (key: the key it falls on, if not its midi);
// piano: layout.js keyboard();
// clock: seconds into the video.
import { VIDEO, FALL_SECONDS, BLACK_KEY, KEY_GAP, noteLetter } from './layout.js';
import { SWARA_BY_SEMITONE } from '../songs/carnatic.js';

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

const BG = '#3b3e47'; // lighter than the app's fall area, so black-key notes stand out (the user, 2026-11-21)
// white-key notes are white, black-key notes near-black with a light edge
const NOTE = {
  white: { fill: '#f1f0ec', edge: '#9a9ea8', text: '#1b1c20' },
  black: { fill: '#111214', edge: '#c4c7ce', text: '#ffffff' },
};
const PRESSED = { white: '#bdbcb7', black: '#5a5d65' };

// A falling note's letter as a picture, drawn twice the size and scaled down when used. Text
// drawn straight onto the canvas snaps to whole pixels, so it moved in little jumps while its
// note slid smoothly (the user, 2026-12-02); a picture can sit between pixels like the note.
const SPRITES = new Map();
function letterSprite(text, size, color) {
  const key = `${text}|${size}|${color}`;
  let sp = SPRITES.get(key);
  if (!sp) {
    const font = `700 ${size * 2}px system-ui, sans-serif`;
    const probe = new OffscreenCanvas(1, 1).getContext('2d');
    probe.font = font;
    const width = Math.ceil(probe.measureText(text).width) + 8;
    const baseline = Math.ceil(size * 2 * 1.1);
    const canvas = new OffscreenCanvas(width, Math.ceil(size * 2 * 1.45));
    const c = canvas.getContext('2d');
    c.font = font;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(text, width / 2, baseline);
    sp = { canvas, baseline };
    SPRITES.set(key, sp);
  }
  return sp;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

// `caption`: lines written under the piano (the reel's song name and composer)
// `pxPerSecond`: how fast notes fall (default: from the top to the keys in FALL_SECONDS)
export function drawFrame(g, { notes, piano, clock, frame = VIDEO, caption = [], pxPerSecond }) {
  const { width: W } = frame;
  const { keys, top: KEYS_TOP, height: KEYS_HEIGHT } = piano;
  const PX_PER_SECOND = pxPerSecond ?? KEYS_TOP / FALL_SECONDS;
  const FALL_TOP = frame.top ?? 0; // where the notes come into view (below a reel's song name)
  const w = [...keys.values()].find(k => !k.black).width;
  const s = w / 72; // scale from the app's Big key
  g.fillStyle = BG;
  g.fillRect(0, 0, W, frame.height);

  // faint lines at every C and F, to help the eye
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (const [midi, k] of keys) {
    if (midi % 12 === 0 || midi % 12 === 5) g.fillRect(k.x, FALL_TOP, 1, KEYS_TOP - FALL_TOP);
  }

  // falling notes, clipped to the fall area
  const sounding = new Set();
  g.save();
  g.beginPath();
  g.rect(0, FALL_TOP, W, KEYS_TOP - FALL_TOP);
  g.clip();
  for (const n of notes) {
    const key = n.key ?? n.midi;
    const k = keys.get(key);
    if (!k) continue;
    const bottom = KEYS_TOP - (n.start - clock) * PX_PER_SECOND;
    const top = bottom - Math.max(n.dur * PX_PER_SECOND - 4, 10);
    if (top > KEYS_TOP || bottom < FALL_TOP) continue;
    const on = clock >= n.start && clock < n.start + n.dur;
    if (on) sounding.add(key);
    const style = k.black ? NOTE.black : NOTE.white;
    g.shadowColor = 'rgba(255,255,255,0.7)';
    g.shadowBlur = on ? 22 : 0;
    g.fillStyle = style.fill;
    roundRect(g, k.x + 2, top, k.width - 4, bottom - top, 6);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = style.edge;
    g.lineWidth = 1.5;
    g.stroke();
    // the note name at the bottom of each falling note (the user, 2026-11-22)
    const letter = noteLetter(bottom - top, Math.round((k.black ? 12 : 14) * s));
    if (letter) { // moves with the note, so it slides under the keys too
      const sp = letterSprite(NAMES[n.midi % 12], letter.size, style.text);
      const w2 = sp.canvas.width / 2;
      g.drawImage(sp.canvas, k.x + k.width / 2 - w2 / 2, bottom - letter.up - sp.baseline / 2, w2, sp.canvas.height / 2);
    }
  }
  g.restore();

  // the piano, like the app's: rounded bottoms, a small gap, note and swara names on every key
  const gap = w * KEY_GAP;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const label = (midi, k, top, bottom, black) => {
    g.fillStyle = black ? '#ffffff' : '#1b1c20';
    g.font = `700 ${Math.round((black ? 15 : 18) * s)}px system-ui, sans-serif`;
    g.fillText(NAMES[midi % 12], k.x + k.width / 2, bottom - (black ? 10 : 12) * s - (black ? 11 : 13) * s * 1.25);
    g.globalAlpha = 0.85;
    g.font = `400 ${Math.round((black ? 11 : 13) * s)}px system-ui, sans-serif`;
    g.fillText(SWARA_BY_SEMITONE[midi % 12], k.x + k.width / 2, bottom - (black ? 10 : 12) * s);
    g.globalAlpha = 1;
  };
  for (const [midi, k] of keys) {
    if (k.black) continue;
    g.fillStyle = sounding.has(midi) ? PRESSED.white : '#f1f0ec';
    g.beginPath();
    g.roundRect(k.x + gap / 2, KEYS_TOP, k.width - gap, KEYS_HEIGHT, [0, 0, 8 * s, 8 * s]);
    g.fill();
    label(midi, k, KEYS_TOP, KEYS_TOP + KEYS_HEIGHT, false);
  }
  for (const [midi, k] of keys) {
    if (!k.black) continue;
    const h = KEYS_HEIGHT * BLACK_KEY.length;
    g.fillStyle = sounding.has(midi) ? PRESSED.black : '#111214';
    g.beginPath();
    g.roundRect(k.x, KEYS_TOP, k.width, h, [0, 0, 4 * s, 4 * s]);
    g.fill();
    label(midi, k, KEYS_TOP, KEYS_TOP + h, true);
  }
  // the reel's song name and composer, near the top (REEL.captionY)
  caption.forEach((line, i) => {
    g.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,0.75)';
    let size = i === 0 ? 60 : 46;
    g.font = `${i === 0 ? 700 : 400} ${size}px system-ui, sans-serif`;
    const fit = g.measureText(line).width;
    if (fit > W - 80) { size = Math.floor(size * (W - 80) / fit); g.font = `${i === 0 ? 700 : 400} ${size}px system-ui, sans-serif`; }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // the lines centred on the frame's captionY, or else in the space below the piano
    const band = frame.height - (KEYS_TOP + KEYS_HEIGHT);
    const y = frame.captionY ?? KEYS_TOP + KEYS_HEIGHT + band / 2;
    g.fillText(line, W / 2, y + (i - (caption.length - 1) / 2) * 80);
  });
  g.textAlign = 'left';
}

// The closing card (the user, 2026-12-01): asks viewers to comment the songs they want notes
// for, white on black (the user, 2026-12-01). Drawn over the last frame; t = seconds since the card began, it fades in over 0.6 s.
export const END_TEXT = ['Need piano notes for any song/melody?', 'Comment the song name below'];
// A line too wide for the frame (the reel's first line) is split in two at the middle space.
function fitLines(g, text, maxWidth) {
  if (g.measureText(text).width <= maxWidth) return [text];
  const spaces = [...text.matchAll(/ /g)].map(m => m.index);
  const at = spaces.reduce((best, i) => (Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2) ? i : best), spaces[0]);
  return [text.slice(0, at), text.slice(at + 1)];
}

export function drawEndCard(g, t, frame = VIDEO) {
  const { width: W, height: H } = frame;
  const a = Math.min(1, Math.max(0, t / 0.6));
  g.save();
  g.globalAlpha = a;
  g.fillStyle = '#000000';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.font = '700 64px system-ui, sans-serif';
  const first = fitLines(g, END_TEXT[0], W - 80);
  const y0 = H / 2 - 60 - (first.length - 1) * 80; // extra lines go upwards
  first.forEach((line, i) => g.fillText(line, W / 2, y0 + i * 80));
  g.fillStyle = '#ffffff';
  g.font = '400 56px system-ui, sans-serif';
  fitLines(g, END_TEXT[1], W - 80).forEach((line, i) => g.fillText(line, W / 2, H / 2 + 50 + i * 70));
  // a small arrow pointing down to the comments
  const ay = H / 2 + 150 + (g.measureText(END_TEXT[1]).width > W - 80 ? 70 : 0);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(W / 2, ay - 20); g.lineTo(W / 2, ay + 30);
  g.moveTo(W / 2 - 22, ay + 8); g.lineTo(W / 2, ay + 30); g.lineTo(W / 2 + 22, ay + 8);
  g.stroke();
  g.restore();
}
