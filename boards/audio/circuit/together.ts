/**
 * What can be recorded at the same time. The PCM1865 has four channels. 1 and 3 can pick any of its left contacts, 2 and 4
 * any of its right ones (SLAS831D page 30). The switches in front of it are in `modules.ts`.
 */
type Need = Readonly<{
  /** How many channels it takes on each side. The microphone uses two left contacts as a pair, but one channel. */
  left: 0 | 1;
  right: 0 | 1;
  /** Where the plug goes. Two sources cannot share one. */
  socket?: 'Combo' | 'Line in';
  /** Contacts or switches of which there is one. */
  uses?: readonly ('INSTRUMENT_PICKED' | 'PICK_A' | 'PICK_B')[];
  /** Works with either of these, so one of the two has to be left. */
  either?: readonly ['PICK_A', 'PICK_B'];
}>;
export const SOURCES = {
  Microphone: { left: 1, right: 0, socket: 'Combo' },
  'Guitar in Line in': {
    ...{ left: 0, right: 1, socket: 'Line in' },
    uses: ['INSTRUMENT_PICKED'],
  },
  'Instrument in the combo socket': {
    ...{ left: 0, right: 1, socket: 'Combo' },
    uses: ['INSTRUMENT_PICKED'],
  },
  'Built-in microphone': { left: 0, right: 1 },
  'Line in, stereo': { left: 1, right: 1, socket: 'Line in', either: ['PICK_A', 'PICK_B'] },
  'Module left': { left: 1, right: 1, uses: ['PICK_A'] },
  'Module right': { left: 1, right: 1, uses: ['PICK_B'] },
} as const satisfies Record<string, Need>;
export type Source = keyof typeof SOURCES;
export const NAMES = Object.keys(SOURCES) as readonly Source[];

const isUnique = (all: readonly unknown[]) => new Set(all).size === all.length;
export const canPlay = (names: readonly Source[]) => {
  const needs: readonly Need[] = names.map((name) => SOURCES[name]);
  const sum = (side: 'left' | 'right') => needs.reduce((all, need) => all + need[side], 0);
  const used = needs.flatMap(({ uses = [] }) => uses);
  const sockets = needs.flatMap(({ socket }) => (socket === undefined ? [] : [socket]));
  const isLeft = needs.every(
    ({ either }) => either === undefined || either.some((one) => !used.includes(one)),
  );
  return sum('left') <= 2 && sum('right') <= 2 && isUnique(used) && isUnique(sockets) && isLeft;
};

/** Channel of each source. A stereo one takes 3 and 4, and 1 and 2 when there are two of them. */
export const channelsOf = (names: readonly Source[]) => {
  const pairs = names.filter((name) => SOURCES[name].left + SOURCES[name].right === 2);
  return names.map((name) => {
    if (pairs.includes(name)) return pairs.indexOf(name) === 0 ? '3, 4' : '1, 2';
    return SOURCES[name].left === 1 ? '1' : '2';
  });
};

/** The two tables of requirements.md. */
export const pairTable = () => [
  `| | ${NAMES.join(' | ')} |`,
  `|---|${NAMES.map(() => '---|').join('')}`,
  ...NAMES.map((one) => {
    const cells = NAMES.map((other) => {
      if (one === other) return '';
      return canPlay([one, other]) ? 'yes' : '**no**';
    });
    return `| **${one}** | ${cells.join(' | ')} |`;
  }),
];
export const SETS: readonly (readonly Source[])[] = [
  ['Microphone', 'Guitar in Line in'],
  ['Microphone', 'Guitar in Line in', 'Module left'],
  ['Microphone', 'Line in, stereo'],
  ['Guitar in Line in', 'Module right'],
  ['Instrument in the combo socket', 'Line in, stereo'],
  ['Line in, stereo', 'Module left'],
  ['Module left', 'Module right'],
];
export const setTable = () => [
  '| Together | Channels of the PCM1865 |',
  '|---|---|',
  ...SETS.map((names) => {
    const channels = channelsOf(names);
    return `| ${names.join(' + ')} | ${names.map((name, i) => `${name}: ${channels[i] ?? ''}`).join('. ')} |`;
  }),
];
