import { around, type Part, twoRows } from '../kit/part';

/** Eight switches that let go when the board has no power, so that nobody can feed it through a line with a clock. */
export const SN74CBTLV3245A: Part = {
  number: 'SN74CBTLV3245APWR',
  sheet: 'https://www.ti.com/lit/ds/symlink/sn74cbtlv3245a.pdf',
  // prettier-ignore
  pins: [
    'NC1', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'GND',
    'B8', 'B7', 'B6', 'B5', 'B4', 'B3', 'B2', 'B1', 'OE_N', 'VCC',
  ],
  pads: twoRows({ count: 20, pitch: 0.65, x: 2.9, width: 1.5, height: 0.45 }),
  room: around(3.85, 3.5),
  kicad: 'Package_SO/TSSOP-20_4.4x6.5mm_P0.65mm',
  kinds: {
    input: ['OE_N'],
    power_in: ['VCC', 'GND'],
  },
  height: 1.2,
};
