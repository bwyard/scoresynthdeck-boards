import { deckOf } from '../../../kit/bench/deck';
import { ITEMS } from '../circuit/converter';

/** The parts of this board for ngspice. Values and nets are those of `converter.ts`, nothing is typed twice. */
export const { parts, partsOn } = deckOf(ITEMS);
