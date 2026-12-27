import { around, type Part, twoPads } from '../kit/part';

/** Vishay asks for pads of 1.52 x 1.68 mm at least, and at most 1.88 mm between them. */
const SMA: Pick<Part, 'pins' | 'pads' | 'room' | 'kicad' | 'isPolar' | 'height'> = {
  pins: ['CATHODE', 'ANODE'],
  pads: twoPads(2, 2.5, 1.8),
  room: around(3.5, 1.75),
  kicad: 'Diode_SMD/D_SMA',
  isPolar: true,
  height: 2.29,
};
const SURGE: Pick<Part, 'sheet' | 'sheetSays'> = {
  sheet: 'https://www.vishay.com/docs/88390/smaj50a.pdf',
  sheetSays: 'the sheet is for the whole family, SMAJ5.0A to SMAJ188CA',
};
/** On 5 V. Passes nothing up to 6 V, and holds a surge at 10.3 V. */
export const SURGE_DIODE_6V: Part = { ...SMA, number: 'SMAJ6.0A-E3/61', ...SURGE };
/** On the two supplies of the amplifiers. Passes nothing up to 6.5 V, and holds a surge at 11.2 V. */
export const SURGE_DIODE_6V5: Part = { ...SMA, number: 'SMAJ6.5A-E3/61', ...SURGE };
export const SCHOTTKY: Part = {
  ...SMA,
  number: 'SS14-E3/61T',
  sheet: 'https://www.vishay.com/docs/88746/ss12.pdf',
};
