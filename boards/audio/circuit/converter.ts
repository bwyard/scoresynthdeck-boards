import { ADC, DACS, HEADPHONE_FILTERS, OWN_CLOCK } from './converters';
import { type Item, move, type Place } from '../../../kit/item';
import { GUITAR, MODULE_AMPLIFIERS, MODULE_CONVERTER, PICKS, PLACES } from './modules';
import { AMP_AMPLIFIERS, AMP_SOCKET, MAIN_AMPLIFIERS, MAIN_SOCKETS } from './outputs';
import { FROM_PI, PLUGS, SILENCE, TESTS, TO_BOARDS } from './plugs';
import { CLEAN, GUARD, SWITCHER, THREE_VOLT } from './supplies';

/**
 * The converter board: its size, and all groups together. What is in a group, what is connected to what, and where it
 * is, is in the file of the group. Why it is like this is in why.md.
 */
export const SIZE = { width: 120, height: 94 } as const;
export const LAYERS = 4 as const;
/** For M2.5, without metal around them: the board may touch the case in one place only, and that is a wire. */
export const HOLES = { diameter: 2.7, x: 56, y: 43 } as const;
/** Bare round marks for the machine that places the parts. Not a mirror image of each other, so it sees a wrong turn. */
export const MARKS: readonly Place[] = [
  [-50.5, -42],
  [50.5, -42.5],
  [50.2, 42],
];

/** Everything but the plugs and the strip for the modules along the top. */
const below = (items: readonly Item[]) => move([0, -9], items);
/** The groups of the picture. */
export const BLOCKS = {
  Plugs: PLUGS,
  'Lines from the Pi': below(FROM_PI),
  'Silence until it is meant': below(SILENCE),
  '5 V, guarded': below(GUARD),
  '±7.5 V, switched': below(SWITCHER),
  '±6 V, clean': below(CLEAN),
  '3.3 V, three times': below(THREE_VOLT),
  'Converters out': below(DACS),
  'Converter in': below(ADC),
  'Own clock': below(OWN_CLOCK),
  'Headphone filters': below(HEADPHONE_FILTERS),
  'To other boards': below(TO_BOARDS),
  'Main amplifiers': below(MAIN_AMPLIFIERS),
  'XLR protection': below(MAIN_SOCKETS),
  'Amp amplifiers': below(AMP_AMPLIFIERS),
  'Amp protection': below(AMP_SOCKET),
  'Test points': below(TESTS),
  'Converter for modules': MODULE_CONVERTER,
  'Module amplifiers': MODULE_AMPLIFIERS,
  'What is heard': PICKS,
  'Guitar input': GUITAR,
  'Module places': PLACES,
} as const satisfies Record<string, readonly Item[]>;
export const ITEMS: readonly Item[] = Object.values(BLOCKS).flat();
