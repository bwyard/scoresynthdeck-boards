import { around, type Part, twoRows } from '../kit/part';

/** Remembers that the program has asked for sound since the last time the power was not good. */
export const SN74LVC1G175: Part = {
  number: 'SN74LVC1G175DBVR',
  sheet: 'https://www.ti.com/lit/ds/symlink/sn74lvc1g175.pdf',
  pins: ['CLK', 'GND', 'D', 'Q', 'VCC', 'CLR_N'],
  pads: twoRows({ count: 6, pitch: 0.95, x: 1.3, width: 1.1, height: 0.6 }),
  room: around(2.05, 1.7),
  kicad: 'Package_TO_SOT_SMD/SOT-23-6',
  kinds: { input: ['CLK', 'D', 'CLR_N'], output: ['Q'], power_in: ['VCC', 'GND'] },
  height: 1.45,
};
