import { around, type Part } from '../kit/part';
import { SOT23 } from './shapes';

/** Says "not good" while 3.3 V is below 2.93 V, and 0.2 seconds longer. */
export const TLV803E: Part = {
  number: 'TLV803EA29DBZR',
  sheet: 'https://www.ti.com/lit/ds/symlink/tlv803e.pdf',
  pins: ['GND', 'RESET_N', 'VDD'],
  pads: SOT23,
  room: around(1.93, 1.7),
  kicad: 'Package_TO_SOT_SMD/SOT-23',
  kinds: { open_collector: ['RESET_N'], power_in: ['VDD', 'GND'] },
  height: 1.12,
};
