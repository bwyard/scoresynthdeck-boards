import { around, type Part, twoRows } from '../kit/part';

export const OPA1679: Part = {
  number: 'OPA1679IPWR',
  sheet: 'https://www.ti.com/lit/ds/symlink/opa1679.pdf',
  // prettier-ignore
  pins: [
    'OUTA', 'INA_N', 'INA_P', 'VPLUS', 'INB_P', 'INB_N', 'OUTB',
    'OUTC', 'INC_N', 'INC_P', 'VMINUS', 'IND_P', 'IND_N', 'OUTD',
  ],
  pads: twoRows({ count: 14, pitch: 0.65, x: 2.9, width: 1.5, height: 0.45 }),
  room: around(3.9, 2.75),
  kicad: 'Package_SO/TSSOP-14_4.4x5mm_P0.65mm',
  kinds: {
    input: ['INA_N', 'INA_P', 'INB_N', 'INB_P', 'INC_N', 'INC_P', 'IND_N', 'IND_P'],
    output: ['OUTA', 'OUTB', 'OUTC', 'OUTD'],
    power_in: ['VPLUS', 'VMINUS'],
  },
  height: 1.2,
};
