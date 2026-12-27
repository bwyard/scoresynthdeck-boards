import { around, type Part, twoRows } from '../kit/part';

/** Four switches for sound, each between two sources. Low picks B. SCDS442C pages 3 and 27. TI calls its supplies VDD and VSS. VSS is
 * -6 V here, and KiCad takes that name for a ground, so they are called as in the amplifiers. */
export const TMUX6234: Part = {
  number: 'TMUX6234PWR',
  sheet: 'https://www.ti.com/lit/ds/symlink/tmux6234.pdf',
  // prettier-ignore
  pins: [
    'SEL1', 'S1A', 'D1', 'S1B', 'VMINUS', 'GND', 'S2B', 'D2', 'S2A', 'SEL2',
    'SEL3', 'S3A', 'D3', 'S3B', 'EN_N', 'VPLUS', 'S4B', 'D4', 'S4A', 'SEL4',
  ],
  pads: twoRows({ count: 20, pitch: 0.65, x: 2.9, width: 1.5, height: 0.45 }),
  room: around(3.85, 3.5),
  kicad: 'Package_SO/TSSOP-20_4.4x6.5mm_P0.65mm',
  kinds: {
    input: ['SEL1', 'SEL2', 'SEL3', 'SEL4', 'EN_N'],
    power_in: ['VPLUS', 'VMINUS', 'GND'],
  },
  height: 1.2,
};
