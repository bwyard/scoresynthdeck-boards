import { around, type Part, twoPads } from '../kit/part';

/**
 * Not fitted: only if the first board clicks when somebody pulls the power. Panasonic, catalog of 2026-04, FT series. Page 78:
 * 1500 uF, 20 % more or less, 10 V, 60 mOhm and 1.19 A of ripple at 100 kHz, 5000 hours at 105 °C. Page 76: 10 mm wide, 10.5
 * high and 12 long at most, and up to 30 % less capacity at the end of that life. Page 11: pads for size G.
 */
export const HUGE_CAPACITOR: Part = {
  number: 'EEE-FT1A152GP',
  sheet: 'https://industrial.panasonic.com/cdbs/www-data/pdf/RDE0000/RDE0000COL99.pdf',
  pins: ['PLUS', 'MINUS'],
  pads: twoPads(4.35, 4.1, 2),
  room: around(6.65, 5.5),
  kicad: 'Capacitor_SMD/CP_Elec_10x10.5',
  isPolar: true,
  height: 10.5,
};
