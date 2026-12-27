import { around, type Part, twoRows } from '../kit/part';

export const SN74LVC08A: Part = {
  number: 'SN74LVC08APWR',
  sheet: 'https://www.ti.com/lit/ds/symlink/sn74lvc08a.pdf',
  // prettier-ignore
  pins: ['1A', '1B', '1Y', '2A', '2B', '2Y', 'GND', '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'],
  pads: twoRows({ count: 14, pitch: 0.65, x: 2.9, width: 1.5, height: 0.45 }),
  room: around(3.9, 2.75),
  kicad: 'Package_SO/TSSOP-14_4.4x5mm_P0.65mm',
  kinds: {
    input: ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'],
    output: ['1Y', '2Y', '3Y', '4Y'],
    power_in: ['VCC', 'GND'],
  },
  height: 1.2,
};
