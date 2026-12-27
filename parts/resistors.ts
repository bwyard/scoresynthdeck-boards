import { around, type Part, twoPads } from '../kit/part';
import { ENDS } from './shapes';

/** 2490 is written 2K49, 49.9 is 49R9, and a million is 1M. */
const codeOf = (ohm: number) => {
  const large = ohm < 1_000_000 ? ([ohm / 1000, 'K'] as const) : ([ohm / 1_000_000, 'M'] as const);
  const [value, letter] = ohm < 1000 ? ([ohm, 'R'] as const) : large;
  const [whole = '', rest = ''] = String(value).split('.');
  return `${whole}${letter}${rest}`;
};
const RESISTOR_SHEET =
  'https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L';
/** 1 %, 0.1 W. */
export const resistor = (ohm: number): Part => ({
  number: `RC0603FR-07${codeOf(ohm)}L`,
  sheet: RESISTOR_SHEET,
  pins: ENDS,
  pads: twoPads(0.825, 0.8, 0.95),
  room: around(1.48, 0.73),
  kicad: 'Resistor_SMD/R_0603_1608Metric',
  height: 0.55,
});
/**
 * 0.1 %, 25 ppm for each degree, 0.1 W, made of a thin film of metal: for the way of the sound, and where the value has to
 * be exact. RT series V.17 pages 2 and 5.
 */
export const fineResistor = (ohm: number): Part => ({
  ...resistor(ohm),
  number: `RT0603BRD07${codeOf(ohm)}L`,
  sheet: 'https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L',
});
/** 1 %, 0.25 W. */
export const largeResistor = (ohm: number): Part => ({
  number: `RC1206FR-07${codeOf(ohm)}L`,
  sheet: RESISTOR_SHEET,
  pins: ENDS,
  pads: twoPads(1.4625, 1.125, 1.75),
  room: around(2.28, 1.13),
  kicad: 'Resistor_SMD/R_1206_3216Metric',
  height: 0.65,
});
