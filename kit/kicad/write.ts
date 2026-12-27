import { mkdir, writeFile } from 'node:fs/promises';
import { type Board, itemsOf } from '../board';
import { footprintLibrary } from './footprints';
import { boardNode } from './pcb';
import { rulesOf, settingsOf } from './rules';
import { schematics, symbolLibrary } from './schematic';
import { type Node, text, write } from './text';

const table = (project: string, kind: 'sym' | 'fp', file: string): Node => [
  ...[`${kind}_lib_table`, ['version', 7]],
  [
    ...['lib', ['name', text(project)], ['type', text('KiCad')]],
    ...[
      ['uri', text(`\${KIPRJMOD}/${file}`)],
      ['options', text('')],
    ],
    ['descr', text('Every part of this board')],
  ],
];
const filesOf = (board: Board): readonly (readonly [string, string])[] => {
  const { project } = board;
  return (
    [
      ...schematics(board),
      [`${project}.kicad_sym`, symbolLibrary(board)],
      [`${project}.kicad_pcb`, boardNode(board)],
      ...footprintLibrary(
        itemsOf(board).map(({ part }) => part),
        board.holes.diameter,
      ).map(([name, node]) => [`${project}.pretty/${name}`, node] as const),
      ['sym-lib-table', table(project, 'sym', `${project}.kicad_sym`)],
      ['fp-lib-table', table(project, 'fp', `${project}.pretty`)],
    ] as const
  ).map(([name, node]) => [name, `${write(node)}\n`]);
};

const settings = (board: Board) =>
  `${JSON.stringify(
    {
      board: { design_settings: { meta: { version: 2 }, rules: settingsOf(board) } },
      meta: { filename: `${board.project}.kicad_pro`, version: 3 },
    },
    null,
    2,
  )}
`;

/** Writes the whole KiCad project into this folder, and gives back all of its text. */
export const writeProject = async (board: Board, folder: string) => {
  const { project } = board;
  await mkdir(`${folder}/${project}.pretty`, { recursive: true });
  const all = [
    ...filesOf(board),
    [`${project}.kicad_pro`, settings(board)] as const,
    [`${project}.kicad_dru`, rulesOf(board)] as const,
  ];
  await Promise.all(all.map(([name, content]) => writeFile(`${folder}/${name}`, content)));
  return all.map(([name, content]) => `${name}\n${content}`).join('');
};
