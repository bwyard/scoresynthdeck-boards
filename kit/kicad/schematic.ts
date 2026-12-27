import { type Board, itemsOf, type Page } from '../board';
import type { Item } from '../item';
import {
  drawPage,
  type End,
  type Look,
  shortValue,
  type Sign,
  signWords,
  type Words,
} from './page';
import type { Spot, Wire } from './route';
import { drawingOf, libraryNode, powerNode, type Side, STEP } from './symbols';
import { effects, idOf, inLibrary, type Node, plainId, stroke, text } from './text';

/** Writes the drawing for KiCad: a first page, and one page for each group. */
const ROOT = 'page 1';
const fileOf = ({ title }: Page) => `${title.toLowerCase().replace(/[^a-z0-9.]+/g, '-')}.kicad_sch`;
const keyOf = (page: Page) => `page ${page.title}`;
const pathOf = (page: Page) => `/${plainId(ROOT)}/${plainId(keyOf(page))}`;
const symbolKey = (name: string, unit: number) => `symbol ${name} ${String(unit)}`;
const mm = ([x, y]: Spot) => [x * STEP, y * STEP] as const;

/** What the drawing and the board both know about a part. */
export const fieldsOf = ({ project }: Board, item: Item) => ({
  Value: shortValue(item),
  Footprint: `${project}:${item.part.kicad.split('/')[1] ?? ''}`,
  Datasheet: item.part.sheet,
  Description: item.says ?? '',
  MPN: item.part.number,
});

/** KiCad turns and mirrors words together with their part, so this undoes it. */
const wordsNode = (field: string, value: string, [at, turn]: readonly [Words, number]): Node => {
  const isMirrored = turn === 180 || turn === 90;
  const shown = isMirrored ? { left: 'right', right: 'left', middle: '' }[at.justify] : at.justify;
  return [
    ...['property', text(field), text(value)],
    ['at', ...mm(at.spot), turn % 180],
    effects(1.1, shown === 'middle' || shown === '' ? [] : [shown]),
  ];
};
const hidden = (field: string, value: string, spot: Spot): Node => [
  ...['property', text(field), text(value), ['at', ...mm(spot), 0]],
  ...[['hide', 'yes'], effects(1.1)],
];
const usedOn = ({ project }: Board, page: Page, [name, unit]: readonly [string, number]): Node => [
  'instances',
  [
    ...['project', text(project)],
    ['path', text(pathOf(page)), ['reference', text(name)], ['unit', unit]],
  ],
];
const symbolNode = (
  board: Board,
  page: Page,
  { item, placed, drawing, title, value }: Look,
): Node => {
  const { Value, ...others } = fieldsOf(board, item);
  const spot: Spot = [placed.x, placed.y];
  return [
    ...[
      'symbol',
      ['lib_id', inLibrary(board.project, drawing.name)],
      ['at', ...mm(spot), placed.turn],
    ],
    ...[
      ['unit', placed.unit + 1],
      ['exclude_from_sim', 'no'],
      ['in_bom', item.isLeftOut === true ? 'no' : 'yes'],
    ],
    ...[
      ['on_board', 'yes'],
      ['dnp', item.isLeftOut === true ? 'yes' : 'no'],
    ],
    idOf(symbolKey(item.name, placed.unit)),
    wordsNode('Reference', item.name, [title, placed.turn]),
    value.words === Value
      ? wordsNode('Value', Value, [value, placed.turn])
      : hidden('Value', Value, spot),
    ...Object.entries(others).map(([field, content]) =>
      field === 'Description' && value.words === content && content !== ''
        ? wordsNode(field, content, [value, placed.turn])
        : hidden(field, content, spot),
    ),
    ...item.part.pins.map((_, i) => [
      ...['pin', text(String(i + 1))],
      idOf(`pin ${item.name} ${String(i)} ${String(placed.unit)}`),
    ]),
    usedOn(board, page, [item.name, placed.unit + 1]),
  ];
};

/** Which way a sign of a supply has to turn to point away from the part. */
const GROUND_TURN: Readonly<Record<Side, number>> = { D: 0, R: 90, U: 180, L: 270 };
const SUPPLY_TURN: Readonly<Record<Side, number>> = { U: 0, L: 90, D: 180, R: 270 };
const signNode = (board: Board, page: Page, sign: Sign, nr: number): Node => {
  const { net, spot, side, key } = sign;
  const turn = (net === 'GND' ? GROUND_TURN : SUPPLY_TURN)[side];
  const name = `${net === 'PWR_FLAG' ? '#FLG' : '#PWR'}${String(nr).padStart(4, '0')}`;
  return [
    ...[
      'symbol',
      ['lib_id', inLibrary(board.project, net)],
      ['at', ...mm(spot), turn],
      ['unit', 1],
    ],
    ...[
      ['exclude_from_sim', 'no'],
      ['in_bom', 'no'],
      ['on_board', 'yes'],
      ['dnp', 'no'],
    ],
    ...[idOf(`sign ${page.title} ${key}`), hidden('Reference', name, spot)],
    wordsNode('Value', net, [signWords(sign), turn]),
    ...['Footprint', 'Datasheet', 'Description'].map((field) => hidden(field, '', spot)),
    ...[['pin', text('1'), idOf(`sign pin ${page.title} ${key}`)], usedOn(board, page, [name, 1])],
  ];
};
const LABEL_TURN: Readonly<Record<Side, number>> = { R: 0, U: 90, L: 180, D: 270 };
const labelNode = (page: Page, { net, spot, side, key }: Sign): Node => [
  ...['global_label', text(net), ['shape', 'passive'], ['at', ...mm(spot), LABEL_TURN[side]]],
  effects(1, [side === 'L' || side === 'D' ? 'right' : 'left']),
  idOf(`label ${page.title} ${key}`),
];

const head = (key: string, paper = 'A4'): readonly Node[] => [
  ...['kicad_sch', ['version', 20250114], ['generator', text('eeschema')]],
  ...[['generator_version', text('9.0')], idOf(key), ['paper', text(paper)]],
];
const titleBlock = ({ about, state, pages }: Board, title: string, nr: number): Node => [
  ...['title_block', ['title', text(title)], ['rev', text('1')]],
  ['company', text(about)],
  ['comment', 1, text(`Page ${String(nr)} of ${String(pages.length + 1)}. ${state}`)],
];
const noteNode = (
  key: string,
  [x, y, words]: readonly [number, number, string],
  size = 1.5,
): Node => [
  ...['text', text(words), ['exclude_from_sim', 'no'], ['at', ...mm([x, y]), 0]],
  ...[effects(size, ['left']), idOf(`note ${key} ${String(x)} ${String(y)}`)],
];
const wireNodes = (key: string, wire: Wire): readonly Node[] =>
  wire.slice(1).map((to, i) => {
    const from = wire[i] ?? to;
    const id = idOf(`wire ${key} ${from.join()} ${to.join()}`);
    return ['wire', ['pts', ['xy', ...mm(from)], ['xy', ...mm(to)]], stroke(0), id];
  });
const openNodes = (key: string, ends: readonly End[]): readonly Node[] =>
  ends
    .filter(({ net }) => net === null)
    .map(({ spot }) => ['no_connect', ['at', ...mm(spot)], idOf(`open ${key} ${spot.join()}`)]);

const pageNode = (board: Board, page: Page, i: number): Node => {
  const { looks, ends, signs, work, dots } = drawPage(board, page);
  const prefix = `${board.project}:`;
  const key = keyOf(page);
  const drawings = new Map(looks.map(({ drawing }) => [drawing.name, drawing])).values();
  const nets = new Set(signs.map(({ net }) => net));
  return [
    ...[...head(`file ${key}`, page.paper), titleBlock(board, page.title, i + 2)],
    [
      'lib_symbols',
      ...[...drawings].map((drawing) => libraryNode(drawing, prefix)),
      ...[...nets].map((net) => powerNode(net, prefix)),
    ],
    ...page.notes.map((note) => noteNode(key, note)),
    ...dots.map(
      (spot): Node => [
        ...['junction', ['at', ...mm(spot)], ['diameter', 0], ['color', 0, 0, 0, 0]],
        idOf(`dot ${key} ${spot.join()}`),
      ],
    ),
    ...openNodes(key, ends),
    ...work.wires.flatMap((wire) => wireNodes(key, wire)),
    ...work.labels.map((label) => labelNode(page, label)),
    ...looks.map((look) => symbolNode(board, page, look)),
    ...signs.map((sign, j) => signNode(board, page, sign, (i + 1) * 200 + j)),
    ['embedded_fonts', 'no'],
  ];
};

const sheetNode = (project: string, page: Page, i: number): Node => {
  const [x, y] = [20 + (i % 3) * 68, 40 + Math.floor(i / 3) * 24];
  const page2 = ['page', text(String(i + 2))];
  return [
    ...['sheet', ['at', ...mm([x, y])], ['size', 56 * STEP, 12 * STEP]],
    ...[
      ['exclude_from_sim', 'no'],
      ['in_bom', 'yes'],
      ['on_board', 'yes'],
      ['dnp', 'no'],
    ],
    ...[stroke(0.2), ['fill', ['color', 0, 0, 0, 0]], idOf(keyOf(page))],
    [
      ...['property', text('Sheetname'), text(page.title), ['at', ...mm([x, y - 1]), 0]],
      effects(1.5, ['left', 'bottom']),
    ],
    [
      ...['property', text('Sheetfile'), text(fileOf(page)), ['at', ...mm([x, y + 13]), 0]],
      effects(1.1, ['left', 'top']),
    ],
    ['instances', ['project', text(project), ['path', text(`/${plainId(ROOT)}`), page2]]],
  ];
};
const rootNode = (board: Board): Node => [
  ...[...head(ROOT), titleBlock(board, board.title, 1), ['lib_symbols']],
  ...board.welcome.map((note) => noteNode('root', note, 2)),
  ...board.pages.map((page, i) => sheetNode(board.project, page, i)),
  ...[
    ['sheet_instances', ['path', text('/'), ['page', text('1')]]],
    ['embedded_fonts', 'no'],
  ],
];

export const symbolLibrary = (board: Board): Node => {
  const all = itemsOf(board).map((item) => drawingOf(board.plugs ?? {}, item));
  const drawings = new Map(all.map((drawing) => [drawing.name, drawing])).values();
  return [
    ...['kicad_symbol_lib', ['version', 20241209], ['generator', text('kicad_symbol_editor')]],
    ['generator_version', text('9.0')],
    ...[...drawings].map((drawing) => libraryNode(drawing)),
    ...[...board.supplies, 'PWR_FLAG'].map((net) => powerNode(net)),
  ];
};
export const schematics = (board: Board): readonly (readonly [file: string, node: Node])[] => [
  [`${board.project}.kicad_sch`, rootNode(board)],
  ...board.pages.map((page, i) => [fileOf(page), pageNode(board, page, i)] as const),
];
/** Where a part is in the drawing, so that the board can point to it. */
export const placeOf = ({ pages }: Board, name: string) => {
  const page = pages.find(({ placed }) => placed.some((other) => other.name === name));
  const units = page?.placed.filter((other) => other.name === name) ?? [];
  const [first] = units;
  if (page === undefined || first === undefined) throw new Error(`${name} is not in the drawing`);
  return {
    ...{ sheet: page.title, file: fileOf(page) },
    path: `${pathOf(page).replace(`/${plainId(ROOT)}`, '')}/${plainId(symbolKey(name, first.unit))}`,
  };
};
