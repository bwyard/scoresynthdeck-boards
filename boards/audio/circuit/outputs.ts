import { C, F, type Item, move, type Place, R, twoEnded } from '../../../kit/item';
import { FILTER, OUT, RECEIVER_OHM } from './limits';
import { BAT54S } from '../../../parts/bat54s';
import { G6K } from '../../../parts/g6k';
import { MMBT3904 } from '../../../parts/mmbt3904';
import { OPA1679 } from '../../../parts/opa1679';
import { DIODE } from '../../../parts/diode';
import { largeResistor } from '../../../parts/resistors';

/** From the converters to the sockets: a filter with an amplifier, diodes, a relay. The values are in `limits.ts`. */
const PULL_DOWN = 10_000;
/** 6 mA into the transistor, for the 60 mA of two cold relays. */
const BASE = 390;

type Leg = Readonly<{
  /** Its parts are numbered from here. */
  nr: number;
  from: string;
  to: string;
  amp: 'A' | 'B' | 'C' | 'D';
}>;
/** Two columns of three places, on the side of the chip where this amplifier is. */
const placesOf = (amp: Leg['amp']) => {
  const x = amp === 'A' || amp === 'B' ? -1 : 1;
  const y = amp === 'A' || amp === 'D' ? 1 : -1;
  return (column: 0 | 1, row: 0 | 1 | 2): Place => [
    x * ([5.65, 8.9] as const)[column],
    y * ([0.9, 2.65, 4.4] as const)[row],
    x === 1 ? 180 : 0,
  ];
};
/** An amplifier that turns the signal over, so the minus of the converter becomes the plus of the socket. */
const leg = ({ nr, from, to, amp }: Leg): readonly Item[] => {
  const [minus, middle, out] = [`${to}_SUM`, `${to}_MID`, `${to}_AMP`];
  const at = placesOf(amp);
  const n = (i: number) => String(nr + i);
  return [
    F(`R${n(1)}`, FILTER.series, [from, middle], at(1, 0)),
    C(`C${n(1)}`, FILTER.middle, ['GND', middle], at(1, 1)),
    F(`R${n(2)}`, FILTER.series, [middle, minus], at(0, 0)),
    F(`R${n(3)}`, FILTER.feedback, [out, minus], at(0, 1)),
    C(`C${n(2)}`, FILTER.across, [out, minus], at(0, 2)),
    F(`R${n(4)}`, OUT.inner, [`${to}_SAFE`, out], at(1, 2)),
  ];
};
type Receiver = Leg & Readonly<{ quiet: string }>;
/**
 * Listens to the difference between a line of a module and the quiet ground of that module. So hum between the two grounds
 * stays out, and an empty place gives nothing.
 */
const receiver = ({ nr, from, quiet, to, amp }: Receiver): readonly Item[] => {
  const [plus, minus] = [`${to}_PLUS`, `${to}_MINUS`];
  const at = placesOf(amp);
  const n = (i: number) => String(nr + i);
  return [
    F(`R${n(1)}`, RECEIVER_OHM, [from, plus], at(0, 0)),
    F(`R${n(2)}`, RECEIVER_OHM, ['GND', plus], at(1, 0)),
    C(`C${n(1)}`, FILTER.across, ['GND', plus], at(1, 1)),
    F(`R${n(3)}`, RECEIVER_OHM, [quiet, minus], at(1, 2)),
    F(`R${n(4)}`, RECEIVER_OHM, [to, minus], at(0, 1)),
    C(`C${n(2)}`, FILTER.across, [to, minus], at(0, 2)),
  ];
};
type Quad = Readonly<{
  name: string;
  nr: number;
  legs: readonly Leg[];
  receivers: readonly Receiver[];
}>;
export const quad = ({ name, nr, legs, receivers }: Quad): readonly Item[] => {
  const used = legs.map(({ amp, to }) => ({
    [`IN${amp}_P`]: 'GND',
    [`IN${amp}_N`]: `${to}_SUM`,
    [`OUT${amp}`]: `${to}_AMP`,
  }));
  const heard = receivers.map(({ amp, to }) => ({
    [`IN${amp}_P`]: `${to}_PLUS`,
    [`IN${amp}_N`]: `${to}_MINUS`,
    [`OUT${amp}`]: to,
  }));
  return [
    {
      name,
      part: OPA1679,
      nets: Object.fromEntries(
        [{ VPLUS: 'VPLUS', VMINUS: 'VMINUS' }, ...used, ...heard].flatMap((nets) =>
          Object.entries(nets),
        ),
      ),
      at: [0, 0],
    },
    C(`C${String(nr + 1)}`, '100nF', ['GND', 'VPLUS'], [-1.65, 3.75]),
    C(`C${String(nr + 2)}`, '100nF', ['GND', 'VMINUS'], [1.65, 3.75]),
    ...legs.flatMap(leg),
    ...receivers.flatMap(receiver),
  ];
};
export const MAIN_AMPLIFIERS: readonly Item[] = move(
  [23, 4],
  quad({
    name: 'U5',
    nr: 500,
    receivers: [],
    legs: [
      { nr: 510, from: 'MAIN_L_N', to: 'XLR_L_HOT', amp: 'A' },
      { nr: 520, from: 'MAIN_L_P', to: 'XLR_L_COLD', amp: 'B' },
      { nr: 530, from: 'MAIN_R_N', to: 'XLR_R_HOT', amp: 'D' },
      { nr: 540, from: 'MAIN_R_P', to: 'XLR_R_COLD', amp: 'C' },
    ],
  }),
);
export const AMP_AMPLIFIERS: readonly Item[] = move(
  [23, -12],
  quad({
    ...{ name: 'U6', nr: 600 },
    legs: [
      { nr: 610, from: 'AMP_L_N', to: 'AMP_TIP', amp: 'A' },
      { nr: 620, from: 'AMP_R_N', to: 'AMP_RING', amp: 'B' },
    ],
    // From the right module. Those of the left one are in `modules.ts`.
    receivers: [
      { nr: 630, from: 'MOD_B_IN_L', quiet: 'MOD_B_QUIET', to: 'FROM_B_L', amp: 'D' },
      { nr: 640, from: 'MOD_B_IN_R', quiet: 'MOD_B_QUIET', to: 'FROM_B_R', amp: 'C' },
    ],
  }),
);

/**
 * Diodes to the supplies, a relay that joins the socket to ground at rest, and 200 ohm. Those are thick film on purpose: they
 * take the blow of a cable with 48 V better, and there is almost no sound across them.
 */
const socket = (n: 1 | 2 | 3, names: readonly [string, string], y: number): readonly Item[] => {
  const [a, b] = names;
  const coil = n === 3 ? 'AMP_COIL' : 'MAIN_COIL';
  const clamp = (name: string, i: number): Item => ({
    name: `D${String(n)}${String(i)}`,
    part: BAT54S,
    nets: { ANODE: 'VMINUS', CATHODE: 'VPLUS', MIDDLE: `${name}_SAFE` },
    at: [-6.85, 1.95 - (i - 1) * 3.9],
  });
  return move(
    [43, y],
    [
      clamp(a, 1),
      clamp(b, 2),
      {
        name: `K${String(n)}`,
        part: G6K,
        nets: {
          ...{ COIL_PLUS: 'V5', COIL_MINUS: coil, REST_A: 'GND', REST_B: 'GND' },
          ...{ ON_A: `${a}_SAFE`, ARM_A: `${a}_RELAY`, ON_B: `${b}_SAFE`, ARM_B: `${b}_RELAY` },
        },
        at: [0, 0],
      },
      twoEnded(`D${String(n)}3`, DIODE, ['V5', coil], [0, 6.65]),
      ...[a, b].map((name, i) => ({
        ...twoEnded(
          `R${String(n)}8${String(i + 1)}`,
          largeResistor(OUT.outer),
          [`${name}_RELAY`, name],
          [7.4, 1.45 - i * 2.9],
        ),
        value: `${String(OUT.outer)}ohm`,
      })),
    ],
  );
};
/** The coil gets no current until the program says so. */
const driver = (n: 1 | 2, line: string, at: Place): readonly Item[] => {
  const nr = String(n);
  return move(at, [
    {
      name: `Q${nr}`,
      part: MMBT3904,
      nets: { BASE: `${line}_BASE`, EMITTER: 'GND', COLLECTOR: `${line}_COIL` },
      at: [0, 0],
    },
    R(`R7${nr}1`, BASE, [`${line}_ON`, `${line}_BASE`], [-3.75, 0.95]),
    R(`R7${nr}2`, PULL_DOWN, [`${line}_ON`, 'GND'], [-3.75, -0.95]),
  ]);
};
export const MAIN_SOCKETS: readonly Item[] = [
  ...socket(1, ['XLR_L_HOT', 'XLR_L_COLD'], 18.5),
  ...socket(2, ['XLR_R_HOT', 'XLR_R_COLD'], 4),
  ...driver(1, 'MAIN', [30, 24]),
];
export const AMP_SOCKET: readonly Item[] = [
  ...socket(3, ['AMP_TIP', 'AMP_RING'], -10.5),
  ...driver(2, 'AMP', [28, -21.5]),
];
