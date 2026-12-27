import type { Part } from '../kit/part';

/**
 * Place 0,0 is contact 1. JST's sheet ePH, pages 1 and 3, seen from above: 2 mm from contact to contact, holes of 0.7 to
 * 0.8 mm, 1.95 mm from the last contact to the end of the housing, 4.5 mm deep with 1.7 mm on one side of the contacts and
 * 2.8 mm on the other. With the 1.7 mm side up, contact 1 is on the left. Our room is 0.5 mm more on each side.
 */
export const plug = (pins: readonly string[]): Part => ({
  number: `B${String(pins.length)}B-PH-K-S`,
  sheet: 'https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf',
  pins,
  pads: pins.map((_, i) => [String(i + 1), i * 2, 0, 1.2, 1.75, 0.75] as const),
  room: [-2.45, -3.3, pins.length * 2 + 0.45, 2.2],
  kicad: `Connector_JST/JST_PH_B${String(pins.length)}B-PH-K_1x${String(pins.length).padStart(2, '0')}_P2.00mm_Vertical`,
  height: 8,
});
