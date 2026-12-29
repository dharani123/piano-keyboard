#!/usr/bin/env python3
"""Turn a Songscription MIDI file into a song pattern for src/songs/library.js.

  python3 tools/midi-to-pattern.py FILE.mid [--track N] [--cut-empty N]

Prints the melody (track 1, the right hand, unless --track says otherwise) one bar a line:
C4 to B4 have no mark, "+" is an octave up, "-" an octave down. Rests before the first note are
left out (the first bar is then short: see the barBeats line). --cut-empty N takes out every
run of N or more bars with no melody. Notes stop where the next one starts.
"""
import argparse
import struct
from collections import defaultdict

NAMES = 'C C# D D# E F F# G G# A A# B'.split()


def snap(beat):
    """To the nearest 48th of a beat (32nds and triplets): the ticks are often slightly off."""
    return round(beat * 48) / 48


def read_midi(data):
    _, count, div = struct.unpack('>HHH', data[8:14])
    pos, tracks, tempos, sigs = 14, [], [], []

    def varlen(p):
        value = 0
        while True:
            byte = data[p]
            p += 1
            value = value * 128 + (byte & 127)
            if byte < 128:
                return value, p

    for _ in range(count):
        end = pos + 8 + struct.unpack('>I', data[pos + 4:pos + 8])[0]
        pos += 8
        tick, status, on, notes = 0, 0, {}, []
        while pos < end:
            delta, pos = varlen(pos)
            tick += delta
            if data[pos] >= 128:
                status = data[pos]
                pos += 1
            if status == 0xFF:
                kind = data[pos]
                size, pos = varlen(pos + 1)
                body = data[pos:pos + size]
                pos += size
                if kind == 0x51:
                    tempos.append((tick / div, 6e7 / int.from_bytes(body, 'big')))
                if kind == 0x58:
                    sigs.append((tick / div, body[0] * 4 / 2 ** body[1]))
            elif status in (0xF0, 0xF7):
                size, pos = varlen(pos)
                pos += size
            elif status >> 4 in (12, 13):
                pos += 1
            else:
                pitch, velocity = data[pos], data[pos + 1]
                pos += 2
                if status >> 4 in (8, 9) and pitch in on:
                    start = on.pop(pitch)
                    notes.append((snap(start / div), snap(tick / div), pitch))
                if status >> 4 == 9 and velocity:
                    on[pitch] = tick
        pos = end
        tracks.append(sorted(notes))
    return tracks, tempos, sorted(sigs)


def note_name(pitch):
    octave = pitch // 12 - 5
    return NAMES[pitch % 12] + ('+' if octave > 0 else '-') * abs(octave)


def token(body, beats):
    beats = round(beats, 3)
    return body if beats == 1 else f'{body}/{beats:g}'


def main():
    args = argparse.ArgumentParser()
    args.add_argument('file')
    args.add_argument('--track', type=int, default=1)
    args.add_argument('--cut-empty', type=int, default=0)
    args = args.parse_args()
    with open(args.file, 'rb') as f:
        tracks, tempos, sigs = read_midi(f.read())
    notes = tracks[args.track]
    print('notes per track:', [len(t) for t in tracks])
    print('tempo:', sorted({round(bpm, 1) for _, bpm in tempos}), ' bar lengths:', sigs)
    print('range:', note_name(min(n[2] for n in notes)), 'to', note_name(max(n[2] for n in notes)))

    last = max(n[1] for n in notes)
    lines, beat, i = [], 0, 0
    sigs = sigs or [(0, 4)]
    while beat < last:
        while i + 1 < len(sigs) and sigs[i + 1][0] <= beat:
            i += 1
        lines.append(beat)
        beat += sigs[i][1]
    lines.append(beat)
    bar_of = lambda t: max(k for k, b in enumerate(lines) if b <= t + 1e-6)

    chords = defaultdict(list)
    for start, stop, pitch in notes:
        chords[start].append((pitch, stop))
    starts = sorted(chords)
    print('chords in the melody:', sum(len(c) > 1 for c in chords.values()))
    bars = [[] for _ in lines]
    print(f'first note: beat {starts[0]:g}, bar {bar_of(starts[0])}: first bar holds {lines[bar_of(starts[0]) + 1] - starts[0]:g} beats')
    for k, start in enumerate(starts):
        after = starts[k + 1] if k + 1 < len(starts) else None
        stop = max(s for _, s in chords[start])
        if after is not None:
            stop = min(stop, after)
        body = ','.join(note_name(p) for p, _ in sorted(chords[start]))
        bars[bar_of(start)].append(token(body, stop - start))
        # the rest up to the next note, split at bar lines
        while after is not None and stop < after - 1e-6:
            b = bar_of(stop)
            to = min(after, lines[b + 1])
            bars[b].append(token('r', to - stop))
            stop = to

    out, k, first = [], 0, bar_of(starts[0])
    rows = [(n, b) for n, b in enumerate(bars) if n >= first and b]
    while k < len(rows):
        run = k
        while run < len(rows) and all(t.startswith('r') for t in rows[run][1]):
            run += 1
        if args.cut_empty and run - k >= args.cut_empty:
            print(f'cut {run - k} empty bars from bar {rows[k][0]}')
            k = run
            continue
        out.append(' '.join(rows[k][1]))
        k += 1
    print(len(out), 'bars\n')
    print(' |\n'.join('              ' + b for b in out))


if __name__ == '__main__':
    main()
