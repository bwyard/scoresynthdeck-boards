import { C, F, type Item, move, type Place, R, twoEnded } from '../../../kit/item';
import { TPS259474 } from '../../../parts/tps259474';
import { TPS65130 } from '../../../parts/tps65130';
import { TPS7A2033 } from '../../../parts/tps7a2033';
import { TPS7A39 } from '../../../parts/tps7a39';
import { LIMIT, RAIL, RAW } from './power';
import { FERRITE } from '../../../parts/ferrite';
import { HUGE_CAPACITOR } from '../../../parts/huge-capacitor';
import { INDUCTOR } from '../../../parts/inductor';
import { LARGE_CAPACITOR } from '../../../parts/large-capacitor';
import { SCHOTTKY, SURGE_DIODE_6V, SURGE_DIODE_6V5 } from '../../../parts/sma-diodes';

/**
 * Everything that makes a supply. The way of the 5 V: plug, U10, ferrite, V5, ferrite, switching supply. The sums are in
 * `power.ts`.
 */
export const GUARD: readonly Item[] = [
  twoEnded('D50', SURGE_DIODE_6V, ['V5_PLUG', 'GND'], [-51.4, -24, 90]),
  ...move(
    [-39.15, -23],
    [
      {
        name: 'U10',
        part: TPS259474,
        nets: {
          ...{ IN: 'V5_PLUG', OUT: 'V5_GATED', GND: 'GND', PG: 'POWER_SEEN', PGTH: 'GUARD_THERE' },
          ...{ ENUV: 'GUARD_LOW', OVLO: 'GUARD_HIGH', ILM: 'GUARD_LIMIT' },
          ...{ DVDT: 'GUARD_SLOW', ITIMER: 'GUARD_WAIT' },
        },
        at: [0, 0],
      },
      C('C1001', '1uF', ['V5_PLUG', 'GND'], [-3.6, -1.6]),
      C('C1002', '10nF', ['GUARD_SLOW', 'GND'], [3.6, -0.9]),
      C('C1005', '10nF', ['GUARD_WAIT', 'GND'], [3.6, 2.6]),
      F('R1001', LIMIT.upper, ['V5_PLUG', 'GUARD_LOW'], [-7.4, 4.4]),
      F('R1002', LIMIT.middle, ['GUARD_LOW', 'GUARD_HIGH'], [-4.1, 4.4]),
      F('R1003', LIMIT.lower, ['GUARD_HIGH', 'GND'], [-0.8, 4.4]),
      R('R1004', LIMIT.current, ['GUARD_LIMIT', 'GND'], [3.6, 0.85]),
      F('R1005', LIMIT.there[0], ['V5', 'GUARD_THERE'], [-6.9, 0.4]),
      F('R1006', LIMIT.there[1], ['GUARD_THERE', 'GND'], [-3.6, 0.4]),
      twoEnded('FB1', FERRITE, ['V5_GATED', 'V5'], [5.85, -2.9]),
      twoEnded('C1003', LARGE_CAPACITOR, ['V5', 'GND'], [10.55, -1.5]),
      C('C1004', '10uF 25V', ['V5', 'GND'], [10.25, -4.7]),
      {
        ...twoEnded('C1006', HUGE_CAPACITOR, ['V5', 'GND'], [-2.85, -8.3, 180]),
        ...{ value: '1500uF 10V', isLeftOut: true },
      },
    ],
  ),
];

/** The parts sit as on TI's evaluation board. The paths of the switched current are the short ones. */
export const SWITCHER: readonly Item[] = move(
  [-13, -25],
  [
    {
      name: 'U11',
      part: TPS65130,
      nets: {
        ...{ INP_1: 'BOOST_COIL', INP_24: 'BOOST_COIL', VPOS: 'RAW_PLUS', FBP: 'RAW_PLUS_FB' },
        ...{ OUTN_13: 'INVERT_COIL', OUTN_14: 'INVERT_COIL', VNEG: 'RAW_MINUS' },
        ...{ FBN: 'RAW_MINUS_FB', VREF: 'RAW_REF', CP: 'BOOST_COMP', CN: 'INVERT_COMP' },
        ...{ INN_5: 'V5_SWITCHER', INN_6: 'V5_SWITCHER', VIN: 'V5_QUIET', BSW: null },
        ...{ ENP: 'SUPPLY_ON', ENN: 'SUPPLY_ON', PSP: 'GND', PSN: 'GND' },
        ...{ PGND_2: 'GND', PGND_3: 'GND', AGND: 'GND', PLATE: 'GND', NC12: null, NC20: null },
      },
      at: [0, 0],
    },
    twoEnded('FB2', FERRITE, ['V5', 'V5_SWITCHER'], [-10.6, -3.5]),
    twoEnded('L1', INDUCTOR, ['V5_SWITCHER', 'BOOST_COIL'], [-5.5, 1.6]),
    C('C1101', '10uF 25V', ['V5_SWITCHER', 'GND'], [-10.6, 1.6, 90]),
    C('C1102', '10uF 25V', ['GND', 'V5_SWITCHER'], [-5.2, -3.9]),
    R('R1101', 100, ['V5_SWITCHER', 'V5_QUIET'], [-7.65, -1.65]),
    C('C1103', '100nF', ['GND', 'V5_QUIET'], [-4.4, -1.65]),
    twoEnded('D60', SCHOTTKY, ['RAW_PLUS', 'BOOST_COIL'], [-4.2, 5.9]),
    C('C1104', '22uF 25V', ['GND', 'RAW_PLUS'], [-9.7, 6.5, 90]),
    C('C1105', '22uF 25V', ['GND', 'RAW_PLUS'], [-13.2, 6.5, 90]),
    C('C1106', '10nF', ['BOOST_COMP', 'GND'], [0.35, 4.4, 90]),
    R('R1102', RAW.plus[1], ['RAW_PLUS_FB', 'GND'], [2.1, 4.4, 90]),
    R('R1103', RAW.plus[0], ['RAW_PLUS_FB', 'RAW_PLUS'], [3.85, 4.4, 90]),
    C('C1107', '10pF', ['RAW_PLUS_FB', 'RAW_PLUS'], [5.6, 4.4, 90]),
    C('C1108', '4.7nF', ['INVERT_COMP', 'GND'], [4.4, 1.75]),
    C('C1109', '220nF', ['RAW_REF', 'GND'], [4.4, 0]),
    R('R1104', RAW.minus[1], ['RAW_MINUS_FB', 'RAW_REF'], [7.65, 1.75]),
    R('R1105', RAW.minus[0], ['RAW_MINUS_FB', 'RAW_MINUS'], [7.65, 0]),
    C('C1110', '10pF', ['RAW_MINUS_FB', 'RAW_MINUS'], [10.9, 0]),
    twoEnded('L2', INDUCTOR, ['INVERT_COIL', 'GND'], [5.6, -7.4]),
    twoEnded('D61', SCHOTTKY, ['INVERT_COIL', 'RAW_MINUS'], [6.75, -3.1]),
    C('C1111', '22uF 25V', ['RAW_MINUS', 'GND'], [12.5, -3.6, 90]),
    C('C1112', '22uF 25V', ['RAW_MINUS', 'GND'], [12.5, -8.5, 90]),
  ],
);

/** The parts sit as in the layout of the data sheet. */
export const CLEAN: readonly Item[] = [
  ...move(
    [11, -30],
    [
      {
        name: 'U12',
        part: TPS7A39,
        nets: {
          ...{ INP: 'RAW_PLUS', EN: 'RAW_PLUS', INN: 'RAW_MINUS', GND: 'GND', PLATE: 'GND' },
          ...{ OUTP: 'VPLUS', OUTN: 'VMINUS', FBP: 'VPLUS_FB', FBN: 'VMINUS_FB' },
          ...{ NR_SS: 'CLEAN_SLOW', BUF: 'CLEAN_REF' },
        },
        at: [0, 0],
      },
      C('C1201', '10uF 25V', ['GND', 'RAW_PLUS'], [-4.8, 2.6]),
      C('C1202', '10nF', ['GND', 'CLEAN_SLOW'], [-3.95, 0]),
      C('C1203', '10uF 25V', ['GND', 'RAW_MINUS'], [-4.8, -2.6]),
      C('C1204', '10uF 25V', ['VPLUS', 'GND'], [4.8, 3.1]),
      C('C1205', '10uF 25V', ['VMINUS', 'GND'], [4.8, -3.1]),
      R('R1201', RAIL.plus[1], ['VPLUS_FB', 'GND'], [3.95, 0.9]),
      R('R1202', RAIL.plus[0], ['VPLUS_FB', 'VPLUS'], [7.2, 0.9]),
      C('C1206', '10nF', ['VPLUS_FB', 'VPLUS'], [10.45, 0.9]),
      R('R1203', RAIL.minus[1], ['VMINUS_FB', 'CLEAN_REF'], [3.95, -0.9]),
      R('R1204', RAIL.minus[0], ['VMINUS_FB', 'VMINUS'], [7.2, -0.9]),
      C('C1207', '10nF', ['VMINUS_FB', 'VMINUS'], [10.45, -0.9]),
    ],
  ),
  // When something holds up an output longer than the input, the current goes around U12. SBVS263B page 35.
  twoEnded('D53', SCHOTTKY, ['RAW_PLUS', 'VPLUS'], [9.6, -23.2]),
  twoEnded('D54', SCHOTTKY, ['VMINUS', 'RAW_MINUS'], [17.4, -23.2]),
  twoEnded('D51', SURGE_DIODE_6V5, ['VPLUS', 'GND'], [28, -27]),
  twoEnded('D52', SURGE_DIODE_6V5, ['GND', 'VMINUS'], [28, -31.5]),
];

/** 3.3 V for one kind of contact. */
export const regulator = (n: 7 | 8 | 9 | 26, out: string, at: Place): readonly Item[] => {
  const nr = String(n);
  return move(at, [
    {
      name: `U${nr}`,
      part: TPS7A2033,
      nets: { IN: 'V5', EN: 'V5', GND: 'GND', NC: null, OUT: out },
      at: [0, 0],
    },
    C(`C${nr}01`, '1uF', ['GND', 'V5'], [-3.05, 0, 90]),
    C(`C${nr}02`, '1uF', ['GND', out], [3.05, 0, 90]),
  ]);
};
export const THREE_VOLT: readonly Item[] = [
  ...regulator(7, 'V3A', [-22.5, -11.5]),
  ...regulator(8, 'V3P', [-31.5, -11.5]),
  ...regulator(9, 'V3D', [-40.5, -11.5]),
];
