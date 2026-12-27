import { benchTable, modelTable } from '../../kit/bench/tables';
import {
  type Documents,
  documentsOf,
  emptyTable,
  partTable,
  type Tables,
  writeDocuments,
} from '../../kit/documents';
import { picture } from '../../kit/picture';
import { results } from './bench/results';
import { wayTable } from './bench/tables';
import { BOARD as CONVERTERS } from './board';
import { cableTable } from './circuit/cable';
import { ITEMS } from './circuit/converter';
import {
  BOARD,
  CURRENT_LIMIT,
  INSIDE,
  MARGINS,
  spareAmp,
  spareVolt,
  STARTS,
  USUAL,
} from './circuit/power';
import { pairTable, setTable } from './circuit/together';

/** The tables and the picture in the documents of this board. `bun boards/audio/documents.ts` writes them. */
const startTable = () => [
  '| | Usual, into the capacitors | At most, into the capacitors | At most, with 3.3 V already awake | Heat in U10 while it starts, at most |',
  '|---|---|---|---|---|',
  ...(
    [
      ['Without C1006, as built', STARTS.without],
      ['With C1006', STARTS.fitted],
    ] as const
  ).map(
    ([name, { usual, capacitors, all, watt }]) =>
      `| ${name} | ${usual.toFixed(2)} A | ${capacitors.toFixed(2)} A | ${all.toFixed(2)} A | ${watt.toFixed(1)} W |`,
  ),
];
const marginTable = () => [
  '| Supply | Most that is asked | What it can give | Spare | Volt that are there | Volt it needs | Spare |',
  '|---|---|---|---|---|---|---|',
  ...Object.entries(MARGINS).map(([name, margin]) => {
    const { asked, given, volt, needed } = margin;
    const isLimited = Number.isFinite(given);
    const amp = isLimited
      ? `${given.toFixed(2)} A | ${(spareAmp(margin) * 100).toFixed(0)} %`
      : 'a wire | |';
    return `| ${name} | ${asked.toFixed(3)} A | ${amp}${isLimited ? ' |' : ''} ${volt.toFixed(2)} | ${needed.toFixed(2)} | ${spareVolt(margin).toFixed(2)} V |`;
  }),
];
const deckTable = () => [
  '| | Watt | Ampere at 5 V |',
  '|---|---|---|',
  ...(
    [
      ['Usual, no module', USUAL.without, USUAL.without / 5],
      ['Usual, with a module', USUAL.withModules, USUAL.withModules / 5],
      ['Worst case, everything loud and shorted', BOARD.watt, BOARD.amp],
    ] as const
  ).map(([name, watt, amp]) => `| ${name} | ${watt.toFixed(1)} | ${amp.toFixed(2)} |`),
  `| The board cuts itself off | | ${CURRENT_LIMIT.map((amp) => amp.toFixed(2)).join(' to ')} |`,
];
const heatTable = () => [
  '| Chip | °C inside, with 60 °C around the board |',
  '|---|---|',
  ...Object.entries(INSIDE).map(([name, celsius]) => `| ${name} | ${celsius.toFixed(0)} |`),
];

const TABLES: Tables = {
  ...{ parts: () => partTable(ITEMS), empty: () => emptyTable(ITEMS) },
  ...{ margins: marginTable, deck: deckTable, heat: heatTable, start: startTable },
  ...{ pairs: pairTable, sets: setTable, cable: cableTable, ways: wayTable },
  ...{ bench: () => benchTable(results()), models: () => modelTable(results()) },
};
const DOCUMENTS: Documents = {
  folder: new URL('.', import.meta.url),
  pages: ['requirements.md', 'why.md', 'bench.md'],
  tables: TABLES,
  picture: { name: 'picture.svg', svg: () => picture('The converter board', CONVERTERS) },
};
export const documents = () => documentsOf(DOCUMENTS);
if (import.meta.main) await writeDocuments(DOCUMENTS);
