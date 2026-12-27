import { around, type Part, twoRows } from '../kit/part';

/** Gives the clock of the oscillator to four chips. The oscillator alone may only drive 15 pF. SNAS791D page 3. */
export const LMK1C1104: Part = {
  number: 'LMK1C1104PWR',
  sheet: 'https://www.ti.com/lit/ds/symlink/lmk1c1104.pdf',
  pins: ['CLKIN', '1G', 'Y0', 'GND', 'Y2', 'VDD', 'Y3', 'Y1'],
  pads: twoRows({ count: 8, pitch: 0.65, x: 2.9, width: 1.5, height: 0.45 }),
  room: around(3.85, 1.75),
  kicad: 'Package_SO/TSSOP-8_4.4x3mm_P0.65mm',
  kinds: { input: ['CLKIN', '1G'], output: ['Y0', 'Y1', 'Y2', 'Y3'], power_in: ['VDD', 'GND'] },
  height: 1.2,
};
