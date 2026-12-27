import { around, type Part, twoPads } from '../kit/part';

export const DIODE: Part = {
  number: '1N4148W-7-F',
  sheet: 'https://www.diodes.com/assets/Datasheets/ds30086.pdf',
  pins: ['CATHODE', 'ANODE'],
  pads: twoPads(1.575, 0.9, 0.95),
  room: around(2.35, 1.15),
  kicad: 'Diode_SMD/D_SOD-123',
  isPolar: true,
  height: 1.35,
};
