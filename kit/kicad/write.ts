import { mkdir, writeFile } from 'node:fs/promises';
import { type Board, itemsOf } from '../board';
import { footprintLibrary } from './footprints';
import { boardNode } from './pcb';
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

/**
 * What the board may not go below. The numbers of a common factory for four layers, with some room:
 * https://jlcpcb.com/capabilities/pcb-capabilities. All of KiCad's own checks stay on, at their own weight.
 */
const RULES = {
  ...{ min_clearance: 0.127, min_track_width: 0.127, min_copper_edge_clearance: 0.3 },
  ...{ min_through_hole_diameter: 0.2, min_via_diameter: 0.45, min_via_annular_width: 0.1 },
  ...{ min_hole_clearance: 0.2, min_hole_to_hole: 0.45, min_silk_clearance: 0 },
  ...{ min_text_height: 1, min_text_thickness: 0.15, solder_mask_to_copper_clearance: 0 },
};
const settings = (project: string) =>
  `${JSON.stringify(
    {
      board: { design_settings: { meta: { version: 2 }, rules: RULES } },
      meta: { filename: `${project}.kicad_pro`, version: 3 },
    },
    null,
    2,
  )}
`;

/** Writes the whole KiCad project into this folder, and gives back all of its text. */
export const writeProject = async (board: Board, folder: string) => {
  const { project } = board;
  await mkdir(`${folder}/${project}.pretty`, { recursive: true });
  const all = [...filesOf(board), [`${project}.kicad_pro`, settings(project)] as const];
  await Promise.all(all.map(([name, content]) => writeFile(`${folder}/${name}`, content)));
  return all.map(([name, content]) => `${name}\n${content}`).join('');
};
