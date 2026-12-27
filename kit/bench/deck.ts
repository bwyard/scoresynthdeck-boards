import { itemIn } from '../board';
import type { Item } from '../item';

/** Turns parts of a board into lines for ngspice. */

const UNIT: Readonly<Record<string, number>> = { p: 1e-12, n: 1e-9, u: 1e-6 };
/** `470pF` and `22uF 25V` in farad. */
export const farad = (value: string) => {
  const [, size = '', unit = ''] = /^([\d.]+)([pnu])F/.exec(value) ?? [];
  return Number(size) * (UNIT[unit] ?? Number.NaN);
};
const ohm = (value = '') => Number.parseFloat(value);
export const spice = (value: number) => value.toExponential(4);

export type Options = Readonly<{
  /** What is left of a capacitor of this value, from 0 to 1. All of it when it is not here. */
  kept?: Readonly<Record<string, number>>;
  /** Which model of the amplifier. */
  amplifier?: 'OPA167x' | 'OPASIMPLE';
  /** Of a chip with several amplifiers: only those with an output that is called like this. */
  only?: RegExp;
  /** Seconds a relay needs. */
  relay?: Readonly<{ operate: number; release: number }>;
}>;
type Line = (item: Item, options: Options) => readonly string[];

const ends = ({ nets }: Item) =>
  Object.values(nets)
    .map((net) => net ?? '')
    .join(' ');
const resistorLine: Line = (item) => [`R_${item.name} ${ends(item)} ${spice(ohm(item.value))}`];
const capacitorLine: Line = (item, { kept }) => {
  const value = item.value ?? '';
  return [`C_${item.name} ${ends(item)} ${spice(farad(value) * (kept?.[value] ?? 1))}`];
};
/** Which contacts of the chip make each amplifier. A single one has no letter. */
const amplifierLines: Line = ({ name, nets }, { only = /./, amplifier = 'OPA167x' }) =>
  ['', 'A', 'B', 'C', 'D'].flatMap((letter) => {
    const pin = (end: string) => nets[letter === '' ? `IN_${end}` : `IN${letter}_${end}`];
    const [plus, minus, out] = [pin('P'), pin('N'), nets[`OUT${letter}`]];
    return typeof plus === 'string' &&
      typeof minus === 'string' &&
      typeof out === 'string' &&
      only.test(out)
      ? [
          `X_${name}${letter} ${plus} ${minus} ${nets.VPLUS ?? ''} ${nets.VMINUS ?? ''} ${out} ${amplifier}`,
        ]
      : [];
  });
const diodeLine =
  (model: string): Line =>
  ({ name, nets }) => [`D_${name} ${nets.ANODE ?? ''} ${nets.CATHODE ?? ''} ${model}`];
const clampLines: Line = ({ name, nets }) => [
  `D_${name}A ${nets.ANODE ?? ''} ${nets.MIDDLE ?? ''} BAT54S`,
  `D_${name}B ${nets.MIDDLE ?? ''} ${nets.CATHODE ?? ''} BAT54S`,
];
/** `m` goes from 0, at rest, to 1 in the time that the relay needs, and back. The old contact opens first. */
const relayLines: Line = ({ name, nets }, { relay = { operate: 3e-3, release: 3e-3 } }) => {
  const net = (pin: string) => nets[pin] ?? '';
  const m = `${name}_M`;
  const coil = `V(${net('COIL_PLUS')},${net('COIL_MINUS')})`;
  // The contacts of `RELAY_ON` move at 0.15 on the way up and at 0.05 on the way down.
  const [up, down] = [spice(0.15e-6 / relay.operate), spice(0.95e-6 / relay.release)];
  return [
    `R_${name} ${net('COIL_PLUS')} ${net('COIL_MINUS')} 194`,
    `C_${name} ${m} 0 1u`,
    `B_${name}P PULLS_${name} 0 V = min(max((${coil} - 2.2) / 0.1, 0), 1)`,
    `B_${name} 0 ${m} I = V(PULLS_${name}) * ${up} * min(max((1 - V(${m})) * 50, 0), 1) - (1 - V(PULLS_${name})) * ${down} * min(max(V(${m}) * 50, 0), 1)`,
    ...['A', 'B'].flatMap((side) => [
      `S_${name}${side}1 ${net(`ON_${side}`)} ${net(`ARM_${side}`)} ${m} 0 RELAY_ON`,
      `S_${name}${side}0 ${net(`REST_${side}`)} ${net(`ARM_${side}`)} 0 ${m} RELAY_REST`,
    ]),
  ];
};
const LINES: readonly (readonly [start: string, line: Line])[] = [
  ['OPA167', amplifierLines],
  ['BAT54S', clampLines],
  ['1N4148W', diodeLine('D4148')],
  ['SS14', diodeLine('SS14')],
  ['SMAJ6.0A', diodeLine('SMAJ60')],
  ['SMAJ6.5A', diodeLine('SMAJ65')],
  ['G6K', relayLines],
  [
    'MMBT3904',
    ({ name, nets }) => [
      `Q_${name} ${nets.COLLECTOR ?? ''} ${nets.BASE ?? ''} ${nets.EMITTER ?? ''} T3904`,
    ],
  ],
  ['T520B107', (item) => [`X_${item.name} ${ends(item)} T520B107`]],
  [
    'EEE-FT1A152',
    (item, options) => [
      ...capacitorLine({ ...item, nets: { ...item.nets, MINUS: `${item.name}_IN` } }, options),
      `R_${item.name} ${item.name}_IN ${item.nets.MINUS ?? ''} 0.06`,
    ],
  ],
  ['MH2029', (item) => [`X_${item.name} ${ends(item)} MH2029`]],
];
const lineOf = (item: Item): Line => {
  const known = LINES.find(([start]) => item.part.number.startsWith(start))?.[1];
  if (known !== undefined) return known;
  if (item.name.startsWith('R')) return resistorLine;
  if (item.name.startsWith('C')) return capacitorLine;
  // Never leave a part out in silence.
  throw new Error(`No model for ${item.name}, ${item.part.number}`);
};

export const deckOf = (items: readonly Item[]) => ({
  /** The parts of the board with these names, as lines. A name that is not there is an error. */
  parts: (names: readonly string[], options: Options = {}) =>
    names.flatMap((name) => {
      const item = itemIn(items, name);
      return lineOf(item)(item, options);
    }),
  /** All parts with one end on a net that matches, except those in `not` and those that are not fitted. */
  partsOn: (net: RegExp, not = /^(TP|J|U)/) =>
    items
      .filter(
        ({ name, nets, isLeftOut }) =>
          isLeftOut !== true &&
          !not.test(name) &&
          Object.values(nets).some((other) => net.test(other ?? '')),
      )
      .map(({ name }) => name),
});
