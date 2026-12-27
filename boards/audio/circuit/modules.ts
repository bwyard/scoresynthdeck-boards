import { dac } from './converters';
import { C, F, type Item, move, type Place, R, twoEnded } from '../../../kit/item';
import { INSTRUMENT, LINE_IN, SEND_OHM } from './limits';
import { OPA1677 } from '../../../parts/opa1677';
import { SN74LVC2G17 } from '../../../parts/sn74lvc2g17';
import { TMUX6219 } from '../../../parts/tmux6219';
import { TMUX6234 } from '../../../parts/tmux6234';
import { quad } from './outputs';
import { largeResistor } from '../../../parts/resistors';
import { regulator } from './supplies';

/**
 * The sound of the two module places, and what picks between them, Line in and a guitar. A is the left place, B the right
 * one. What can be used together is in `together.ts`.
 */

const PULL_DOWN = 10_000;
const PULL_UP = 10_000;
const PULL_DOWN_PI = 4_700;
/** Keeps a wrong plug from hurting the buffer, and rounds the edges so that they do not get into the sound. */
const PULSE_OHM = 470;
const HERE_OHM = 1_000;
/** Between the quiet ground of a module and ours. The current of its USB takes the other way. */
const QUIET_OHM = 10;

/**
 * A fourth converter with its own 3.3 V, so that a module gets its own mix. Address 0x4f. Three of its spare contacts work the
 * switches below. They let go at start, and then the resistors pick Line in and the instrument of the microphone board.
 */
export const MODULE_CONVERTER: readonly Item[] = [
  ...dac({
    ...{ nr: 20, data: 'DATA_MODULES', adr1: 'V3D', adr2: 'V3D', supply: 'V3M' },
    out: [null, 'MOD_L_N', 'MOD_R_N', null],
    picks: { GPIO3: 'PICK_A', GPIO4: 'PICK_B', GPIO5: 'PICK_GUITAR', GPIO6: 'SPARE' },
    at: [-38, 32.2, 90],
  }),
  ...regulator(26, 'V3M', [-47.2, 36.6]),
  ...(['PICK_A', 'PICK_B', 'PICK_GUITAR'] as const).map((net, i) =>
    R(`R200${String(i + 1)}`, PULL_DOWN, [net, 'GND'], [-28.4, 35.6 - i * 2]),
  ),
];

/** Sends left and right to both modules, and hears the left one. The right one is at U6. */
export const MODULE_AMPLIFIERS: readonly Item[] = move(
  [-14.6, 30.4],
  quad({
    ...{ name: 'U21', nr: 2100 },
    legs: [
      { nr: 2110, from: 'MOD_L_N', to: 'SEND_L', amp: 'A' },
      { nr: 2120, from: 'MOD_R_N', to: 'SEND_R', amp: 'B' },
    ],
    receivers: [
      { nr: 2130, from: 'MOD_A_IN_L', quiet: 'MOD_A_QUIET', to: 'FROM_A_L', amp: 'D' },
      { nr: 2140, from: 'MOD_A_IN_R', quiet: 'MOD_A_QUIET', to: 'FROM_A_R', amp: 'C' },
    ],
  }),
);

/** The resistors in front of the two taps of each side of Line in. They are on this side of the switch, so nothing loud reaches it. */
const tap = (nr: number, net: string, kind: keyof typeof LINE_IN, y: number) =>
  F(`R4${String(nr)}`, LINE_IN[kind].series, [`TAP_${net}`, `LINE_${net.slice(-1)}`], [14.6, y]);
/**
 * PICK_A puts the left module where "normal" was, and PICK_B the right one where "loud" was. With both on nothing of Line
 * in is left on the left contact of its socket, and PICK_GUITAR makes that one an input for a guitar.
 */
export const PICKS: readonly Item[] = [
  {
    name: 'U22',
    part: TMUX6234,
    nets: {
      ...{ S1A: 'FROM_A_L', S1B: 'TAP_NORMAL_L', D1: 'NORMAL_L', SEL1: 'PICK_A' },
      ...{ S2A: 'FROM_A_R', S2B: 'TAP_NORMAL_R', D2: 'NORMAL_R', SEL2: 'PICK_A' },
      ...{ S3A: 'FROM_B_R', S3B: 'TAP_LOUD_R', D3: 'LOUD_R', SEL3: 'PICK_B' },
      ...{ S4A: 'FROM_B_L', S4B: 'TAP_LOUD_L', D4: 'LOUD_L', SEL4: 'PICK_B' },
      ...{ EN_N: 'GND', VPLUS: 'VPLUS', VMINUS: 'VMINUS', GND: 'GND' },
    },
    at: [4.2, 28.6],
  },
  C('C2201', '100nF', ['VPLUS', 'GND'], [9.8, 28.2]),
  C('C2202', '100nF', ['GND', 'VMINUS'], [-1.4, 29.4]),
  tap(14, 'NORMAL_L', 'normal', 32.6),
  tap(16, 'LOUD_L', 'loud', 30.7),
  tap(17, 'LOUD_R', 'loud', 28.2),
  tap(15, 'NORMAL_R', 'normal', 26.3),
];
/** A guitar in the left side of Line in. It sees a million ohm, and nothing else hangs on it. */
export const GUITAR: readonly Item[] = [
  R('R2401', INSTRUMENT.load, ['LINE_L', 'GND'], [19.6, 32.6]),
  F('R2402', INSTRUMENT.series, ['LINE_L', 'GUITAR_IN'], [19.6, 30.7]),
  C('C2401', '10pF', ['GUITAR_IN', 'GND'], [19.6, 28.2]),
  {
    name: 'U24',
    part: OPA1677,
    nets: {
      ...{ IN_P: 'GUITAR_IN', IN_N: 'GUITAR', OUT: 'GUITAR' },
      ...{ VPLUS: 'VPLUS', VMINUS: 'VMINUS' },
    },
    at: [24.6, 30.4],
  },
  C('C2402', '100nF', ['VPLUS', 'GND'], [24.6, 33.2]),
  C('C2403', '100nF', ['VMINUS', 'GND'], [24.6, 27.6]),
  {
    name: 'U23',
    part: TMUX6219,
    nets: {
      ...{ S1: 'INSTRUMENT', S2: 'GUITAR', D: 'INSTRUMENT_PICKED', SEL: 'PICK_GUITAR' },
      ...{ EN: 'V3D', VPLUS: 'VPLUS', VMINUS: 'VMINUS', GND: 'GND' },
    },
    at: [31.2, 30.4],
  },
  C('C2301', '100nF', ['VPLUS', 'GND'], [31.2, 27.6]),
  C('C2302', '100nF', ['VMINUS', 'GND'], [31.2, 33.2]),
];

/** What hangs on the plug of one place: protection, and "a module is here". */
const atPlace = (nr: 27 | 28, place: 'A' | 'B', at: Place): readonly Item[] => {
  const n = (i: number) => `R${String(nr)}0${String(i)}`;
  const mod = (net: string) => `MOD_${place}_${net}`;
  return move(at, [
    F(n(1), SEND_OHM, ['SEND_L_SAFE', mod('OUT_L')], [0, 0]),
    F(n(2), SEND_OHM, ['SEND_R_SAFE', mod('OUT_R')], [0, -1.8]),
    R(n(3), PULSE_OHM, [`PULSE_${place}`, mod('PULSE')], [0, -3.6]),
    R(n(4), HERE_OHM, [`${place}_HERE_N`, mod('HERE_N')], [0, -5.4]),
    R(n(5), PULL_UP, ['V3D', mod('HERE_N')], [0, -7.2]),
    {
      ...twoEnded(n(6), largeResistor(QUIET_OHM), ['GND', mod('QUIET')], [0, -9.6]),
      value: `${String(QUIET_OHM)}ohm`,
    },
  ]);
};
/** The time pulse of the Pi, once for each place. */
export const PLACES: readonly Item[] = [
  {
    name: 'U25',
    part: SN74LVC2G17,
    nets: {
      ...{ '1A': 'PI_PULSE', '1Y': 'PULSE_A', '2A': 'PI_PULSE', '2Y': 'PULSE_B' },
      ...{ VCC: 'V3D', GND: 'GND' },
    },
    at: [-48.4, 31.8],
  },
  C('C2501', '100nF', ['V3D', 'GND'], [-48.4, 29]),
  R('R2501', PULL_DOWN_PI, ['PI_PULSE', 'GND'], [-48.4, 27]),
  ...atPlace(27, 'A', [37.8, 37]),
  ...atPlace(28, 'B', [45.4, 37]),
];
