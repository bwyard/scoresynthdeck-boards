import { around, type Part } from '../kit/part';
import { SOT23_5 } from './shapes';

export const TPS7A2033: Part = {
  number: 'TPS7A2033PDBVR',
  sheet: 'https://www.ti.com/lit/ds/symlink/tps7a20.pdf',
  pins: ['IN', 'GND', 'EN', 'NC', 'OUT'],
  pads: SOT23_5,
  room: around(2.05, 1.7),
  kicad: 'Package_TO_SOT_SMD/SOT-23-5',
  kinds: { input: ['EN'], power_in: ['IN', 'GND'], power_out: ['OUT'] },
  height: 1.45,
};
