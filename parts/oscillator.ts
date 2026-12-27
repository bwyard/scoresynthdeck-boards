import { around, type Part } from '../kit/part';

export const OSCILLATOR: Part = {
  number: 'ASE-24.576MHZ-LC-T',
  sheet: 'https://abracon.com/Oscillators/ASEseries.pdf',
  pins: ['ENABLE', 'GND', 'OUT', 'VDD'],
  pads: [
    ['1', -1.05, -0.825, 1.3, 1.1],
    ['2', 1.05, -0.825, 1.3, 1.1],
    ['3', 1.05, 0.825, 1.3, 1.1],
    ['4', -1.05, 0.825, 1.3, 1.1],
  ],
  room: around(2.1, 1.75),
  kicad: 'Oscillator/Oscillator_SMD_Abracon_ASE-4Pin_3.2x2.5mm',
  kinds: { input: ['ENABLE'], output: ['OUT'], power_in: ['VDD', 'GND'] },
  height: 1.2,
};
