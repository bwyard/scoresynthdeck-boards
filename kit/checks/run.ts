import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { kicadCli } from '../tools';

/** Has KiCad look at a drawing or a board, with every rule on, and reads what it says. */
export const runIn =
  (folder: string) =>
  (...args: readonly string[]) => {
    const kicad = kicadCli();
    const { status, stdout, stderr } = spawnSync(kicad, args, { cwd: folder, encoding: 'utf8' });
    if (status !== 0) throw new Error(`${kicad} ${args.join(' ')}\n${stdout}${stderr}`);
  };

export type Found = Readonly<{
  severity: string;
  type: string;
  description: string;
  items: readonly Readonly<{ description: string }>[];
}>;
type Report = Readonly<{
  violations?: readonly Found[];
  unconnected_items?: readonly Found[];
  schematic_parity?: readonly Found[];
  sheets?: readonly Readonly<{ violations: readonly Found[] }>[];
}>;
const foundIn = (report: Report) => [
  ...(report.violations ?? []),
  ...(report.unconnected_items ?? []),
  ...(report.schematic_parity ?? []),
  ...(report.sheets ?? []).flatMap(({ violations }) => violations),
];

const read = async (file: string) => foundIn(JSON.parse(await readFile(file, 'utf8')) as Report);
const JSON_ALL = ['--format', 'json', '--severity-all'];
export const drawingReport = (folder: string, project: string) => {
  runIn(folder)('sch', 'erc', ...JSON_ALL, '-o', 'erc.json', `${project}.kicad_sch`);
  return read(`${folder}/erc.json`);
};
/** Our areas have no copper in them yet, so KiCad fills them first. */
export const boardReport = (folder: string, project: string) => {
  const how = [...JSON_ALL, '--schematic-parity', '--refill-zones'];
  runIn(folder)('pcb', 'drc', ...how, '-o', 'drc.json', `${project}.kicad_pcb`);
  return read(`${folder}/drc.json`);
};
