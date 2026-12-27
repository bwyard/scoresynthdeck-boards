import { around, type Part, twoRows, windows } from '../kit/part';

export const TPS7A39: Part = {
  number: 'TPS7A3901DSCR',
  sheet: 'https://www.ti.com/lit/ds/symlink/tps7a39.pdf',
  // prettier-ignore
  pins: ['INP', 'EN', 'NR_SS', 'GND', 'INN', 'OUTN', 'FBN', 'BUF', 'FBP', 'OUTP', 'PLATE'],
  pads: [
    ...twoRows({ count: 10, pitch: 0.5, x: 1.4, width: 0.6, height: 0.24 }),
    ['11', 0, 0, 1.65, 2.4],
  ],
  room: around(2.15, 2.15),
  kicad: 'Package_SON/Texas_DSC0010J',
  kinds: {
    input: ['EN', 'FBP', 'FBN'],
    output: ['BUF'],
    power_in: ['INP', 'INN', 'GND'],
    power_out: ['OUTP', 'OUTN'],
  },
  plate: {
    windows: [
      ...windows(
        [
          [0, 0.63],
          [0, -0.63],
        ],
        [0.75, 0.53],
      ),
      ...windows(
        [
          [-0.25, 1.53],
          [0.25, 1.53],
          [-0.25, -1.53],
          [0.25, -1.53],
        ],
        [0.125, 0.17],
      ),
    ],
    // TI draws two more, below the solder. Those would have to be filled.
    vias: [
      [-0.575, 0],
      [0.575, 0],
    ],
    fins: [
      ['11', -0.25, 1.45, 0.25, 0.5],
      ['11', 0.25, 1.45, 0.25, 0.5],
      ['11', -0.25, -1.45, 0.25, 0.5],
      ['11', 0.25, -1.45, 0.25, 0.5],
    ],
  },
  height: 0.8,
};
