import { PARTS } from '../../parts/index';
import { type Board, itemsOf } from '../board';

/** Contacts of a part are called like this, whatever they are joined to. */
const GENERAL = new Set(['GND', ...PARTS.flatMap(({ pins }) => pins)]);

/** Words in a text that belong to one board: its nets, its name, and its parts when they are in quotes. */
export const strangersIn = (text: string, folder: string, board: Board): readonly string[] => {
  const items = itemsOf(board);
  const nets = items
    .flatMap((item) => Object.values(item.nets))
    .filter((net) => net !== null && !GENERAL.has(net));
  const words = new Set([...nets, folder, board.project]);
  const parts = new Set(items.map(({ name }) => name));
  return [
    ...(text.match(/[A-Za-z][\w-]*/g) ?? []).filter((word) => words.has(word)),
    ...[...text.matchAll(/'([A-Z]+\d+)'/g)]
      .map(([, word = '']) => word)
      .filter((word) => parts.has(word) && !GENERAL.has(word)),
  ];
};
