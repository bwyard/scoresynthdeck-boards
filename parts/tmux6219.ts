import { around, type Part, twoRows } from '../kit/part';

/** One such switch. Low picks S1. SCDS420E pages 3 and 32, and page 50 for the pads. */
export const TMUX6219: Part = {
  number: 'TMUX6219DGKR',
  sheet: 'https://www.ti.com/lit/ds/symlink/tmux6219.pdf',
  pins: ['D', 'S1', 'GND', 'VPLUS', 'EN', 'SEL', 'VMINUS', 'S2'],
  pads: twoRows({ count: 8, pitch: 0.65, x: 2.2, width: 1.4, height: 0.45 }),
  room: around(3.18, 1.75),
  kicad: 'Package_SO/VSSOP-8_3x3mm_P0.65mm',
  kinds: { input: ['EN', 'SEL'], power_in: ['VPLUS', 'VMINUS', 'GND'] },
  height: 1.1,
};
