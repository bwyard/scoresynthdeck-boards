import { around, type Part, twoPads } from '../kit/part';

/** Green, 2.0 V and at most 2.4 V at 20 mA, at most 30 mA. Würth's sheet, revision 002.009 of 2019-02-26, pages 1 and 2. */
export const GREEN_LED: Part = {
  number: '150060VS75000',
  sheet: 'https://www.we-online.com/components/products/datasheet/150060VS75000.pdf',
  pins: ['CATHODE', 'ANODE'],
  pads: twoPads(0.8, 0.8, 0.8),
  room: around(1.48, 0.73),
  kicad: 'LED_SMD/LED_0603_1608Metric',
  isPolar: true,
  height: 0.8,
};
