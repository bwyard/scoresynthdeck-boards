import { around, type Part, twoRows } from '../kit/part';

/**
 * Two buffers whose inputs may be as slow as they like. The gates and the flip-flop may not: 8 ns for each volt (SCAS283W
 * page 6) and 10 (SCES560H page 5). Contacts: SCES381O page 3.
 */
export const SN74LVC2G17: Part = {
  number: 'SN74LVC2G17DBVR',
  sheet: 'https://www.ti.com/lit/ds/symlink/sn74lvc2g17.pdf',
  pins: ['1A', 'GND', '2A', '2Y', 'VCC', '1Y'],
  pads: twoRows({ count: 6, pitch: 0.95, x: 1.3, width: 1.1, height: 0.6 }),
  room: around(2.05, 1.7),
  kicad: 'Package_TO_SOT_SMD/SOT-23-6',
  kinds: { input: ['1A', '2A'], output: ['1Y', '2Y'], power_in: ['VCC', 'GND'] },
  height: 1.45,
};
