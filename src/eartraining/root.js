// Identify Root (Ear Training): find the tanpura's Sa on the keys.

// The Sa counts in any octave
export const isRoot = (semitone, sa) => semitone === sa;

// Where the tanpura sounds it: F♯ and below as they are, G and above an octave down, so every
// Sa stays in an easy humming range
export const droneSa = sa => (sa > 6 ? sa - 12 : sa);
