import type { Board } from '../../kit/board';
import { BLOCKS, HOLES, LAYERS, MARKS, SIZE } from './circuit/converter';
import { PAGES } from './circuit/pages';

/** The converter board, for the kit. */
export const BOARD: Board = {
  project: 'audio-board',
  title: 'Audio board: converters',
  revision: '0.1',
  about: 'Audio board of the synth deck',
  state: 'Not built and not measured.',
  ...{ size: SIZE, layers: LAYERS, holes: HOLES, marks: MARKS, groups: BLOCKS, pages: PAGES },
  supplies: [
    ...['GND', 'V5_PLUG', 'V5', 'V5_SWITCHER', 'V5_QUIET', 'RAW_PLUS', 'RAW_MINUS'],
    ...['VPLUS', 'VMINUS', 'V3A', 'V3P', 'V3D', 'V3M'],
  ],
  // All that go to the sockets, and those to the other boards.
  plugs: { right: ['J5', 'J6', 'J7', 'J8', 'J10', 'J11'], wide: ['J1', 'J8'] },
  welcome: [
    [20, 16, 'Audio board of the synth deck: 6 channels out, 4 channels in, for a Raspberry Pi 5.'],
    [
      ...([20, 21] as const),
      'Made from the code in the folder board. A name in a box is the same net on every page.',
    ],
    [
      ...([20, 26] as const),
      'Sound out: the Pi, converters out, main out or Amp out. Sound in: converter in, the Pi.',
    ],
  ],
};
