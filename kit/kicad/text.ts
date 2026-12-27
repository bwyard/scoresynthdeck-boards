import { createHash } from 'node:crypto';

/** The files of KiCad are lists in brackets. A name is written as it is, and a text goes through `text`. */
export type Node = string | number | readonly Node[];
export const text = (value: string): Node =>
  `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
const round = (value: number) => String(Number(value.toFixed(4)) + 0);
const flat = (node: Node): string => {
  if (typeof node === 'number') return round(node);
  return typeof node === 'string' ? node : `(${node.map(flat).join(' ')})`;
};
/** Short lists on one line, long ones over many. */
export const write = (node: Node, depth = 0): string => {
  const line = flat(node);
  const start = '\t'.repeat(depth);
  if (typeof node === 'string' || typeof node === 'number' || line.length < 100)
    return start + line;
  const [name = '', ...rest] = node;
  return [
    `${start}(${flat(name)}`,
    ...rest.map((part) => write(part, depth + 1)),
    `${start})`,
  ].join('\n');
};
/** KiCad wants an id for everything. The same thing gets the same one every time. */
export const idOf = (key: string): Node => {
  const hex = createHash('sha256').update(key).digest('hex');
  const parts = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
  ];
  return ['uuid', text([...parts, hex.slice(20, 32)].join('-'))];
};
export const plainId = (key: string) =>
  String((idOf(key) as readonly Node[])[1]).replaceAll('"', '');

/** The numbers that KiCad 10.0 writes itself. A new KiCad may want others: `kicad-cli pcb upgrade --force` shows them. */
const FORMATS = { pcbnew: 20260206, eeschema: 20260306, kicad_symbol_editor: 20251024 } as const;
export const madeBy = (program: keyof typeof FORMATS): readonly Node[] => [
  ...[
    ['version', FORMATS[program]],
    ['generator', text(program)],
  ],
  ['generator_version', text('10.0')],
];

export const effects = (
  size: number,
  justify: readonly string[] = [],
  thickness?: number,
): Node => [
  'effects',
  ['font', ['size', size, size], ...(thickness === undefined ? [] : [['thickness', thickness]])],
  ...(justify.length === 0 ? [] : [['justify', ...justify]]),
];
export const stroke = (width: number): Node => ['stroke', ['width', width], ['type', 'default']];
export const fill = (kind: string): Node => ['fill', ['type', kind]];

/** Each board has an own library, so that the drawing and the board can be compared with it. */
export const inLibrary = (project: string, name: string) => text(`${project}:${name}`);
