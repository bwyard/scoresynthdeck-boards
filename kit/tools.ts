import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { delimiter } from 'node:path';
import { FOLDER, MAKERS } from './bench/models';

/** The two things from outside: KiCad, and the makers' models for the bench. What is wrong with them is said in words. */
const WANTED = '10.0.';
const onPath = () =>
  (process.env.PATH ?? '')
    .split(delimiter)
    .flatMap((folder) => [`${folder}/kicad-cli`, `${folder}/kicad-cli.exe`])
    .find((file) => existsSync(file));
/** KiCad's command-line program. */
export const kicadCli = () => (process.env.KICAD_CLI ?? onPath() ?? '').replaceAll('\\', '/');
/** The folder with `bin` and `share` of KiCad. */
export const kicadHome = () => kicadCli().replace(/\/bin\/[^/]*$/, '');

export const kicadProblems = (): readonly string[] => {
  const file = kicadCli();
  const help = `Install KiCad ${WANTED}x from https://www.kicad.org/download and set KICAD_CLI to its kicad-cli.`;
  if (file === '') return [`KiCad is not found. ${help}`];
  if (!existsSync(file)) return [`KICAD_CLI is ${file}, and there is no such file. ${help}`];
  const { status, stdout } = spawnSync(file, ['version'], { encoding: 'utf8' });
  if (status !== 0) return [`${file} does not start. ${help}`];
  const version = stdout.trim();
  if (!version.startsWith(WANTED)) return [`This is KiCad ${version}. ${help}`];
  return existsSync(`${kicadHome()}/share/kicad/footprints`)
    ? []
    : [`KiCad's own footprints are not in ${kicadHome()}/share/kicad/footprints.`];
};
export const modelProblems = (): readonly string[] => {
  const files = MAKERS.map(({ file, link }) => `${file} from ${link}`).join(', ');
  const help = `It is the folder with the makers' models, unpacked: ${files}. Their terms say nothing about passing them on, so they are not in this repo.`;
  if (FOLDER === '') return [`SPICE_MODELS is not set. ${help}`];
  return MAKERS.flatMap(({ file, sha256 }) => {
    const path = `${FOLDER}/${file}`;
    if (!existsSync(path)) return [`${path} is not there. ${help}`];
    const is = createHash('sha256').update(readFileSync(path)).digest('hex');
    return is === sha256 ? [] : [`${path} is another file than the one we know: ${is}`];
  });
};
/** Stops with words, and not somewhere in the middle. */
export const need = (problems: readonly string[]) => {
  if (problems.length === 0) return;
  console.error(problems.join('\n'));
  process.exit(1);
};
