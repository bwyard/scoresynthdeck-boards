import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Board } from './board';
import { checkRules } from './checks/bad';
import { checkBoard } from './checks/kicad';
import { kicadProblems, modelProblems, need } from './tools';

/**
 * First the bad board, to see that our rules are read. Then everything, for each board: writes the KiCad project, has KiCad check the drawing and the board, compares the
 * connections, runs the bench, fills the documents, and runs the tests. `bun kit/all.ts`, with the names of folders for only
 * those boards. `--no-bench` is for a PC without the makers' models, and `--kicad` only does what needs KiCad.
 */
const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** A folder in `boards` with a `board.ts` is a board. */
const BOARDS = readdirSync(`${ROOT}boards`)
  .filter((name) => existsSync(`${ROOT}boards/${name}/board.ts`))
  .toSorted();
const FLAGS = ['--no-bench', '--kicad'];
const given = process.argv.slice(2);
const flags = given.filter((word) => word.startsWith('-'));
const names = given.filter((word) => !word.startsWith('-'));
const chosen = names.length === 0 ? BOARDS : names;
const isShort = flags.includes('--kicad');
const has = (name: string, file: string) => existsSync(`${ROOT}boards/${name}/${file}`);
const benches =
  isShort || flags.includes('--no-bench') ? [] : chosen.filter((name) => has(name, 'bench/run.ts'));

need([
  ...flags
    .filter((flag) => !FLAGS.includes(flag))
    .map((flag) => `There is no ${flag}, only ${FLAGS.join(' and ')}`),
  ...chosen
    .filter((name) => !BOARDS.includes(name))
    .map((name) => `There is no board ${name}, only ${BOARDS.join(', ')}`),
  ...kicadProblems(),
  ...(benches.length > 0 ? modelProblems() : []),
]);

type Step = Readonly<{ what: string; isGood: boolean }>;
const run = (what: string, program: string, args: readonly string[]): Step => {
  console.log(`\n${what}`);
  const { status } = spawnSync(program, args, { cwd: ROOT, stdio: 'inherit' });
  return { what, isGood: status === 0 };
};
const kicad = async (name: string): Promise<Step> => {
  const what = `${name}: drawing, board and connections`;
  console.log(`\n${what}`);
  const { BOARD } = (await import(`../boards/${name}/board.ts`)) as Readonly<{ BOARD: Board }>;
  return { what, isGood: await checkBoard(BOARD, `${ROOT}out/${name}/kicad`) };
};
const rules = async (): Promise<Step> => {
  const what = 'The bad board: KiCad reads our rules';
  console.log(`
${what}`);
  return { what, isGood: await checkRules(`${ROOT}out/bad-board`) };
};
/** One after the other: each of them needs the whole PC. */
const checked = await chosen.reduce<Promise<readonly Step[]>>(
  async (before, name) => [...(await before), await kicad(name)],
  rules().then((step) => [step]),
);
const bun = process.execPath;
const VITEST = fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url));
const steps: readonly Step[] = [
  ...checked,
  ...benches.map((name) => run(`${name}: bench`, bun, [`boards/${name}/bench/run.ts`])),
  ...(isShort ? [] : chosen.filter((name) => has(name, 'documents.ts'))).map((name) =>
    run(`${name}: documents`, bun, [`boards/${name}/documents.ts`]),
  ),
  ...(isShort
    ? []
    : [run('Tests of the kit and of all boards', 'node', [VITEST, 'run', '--root', ROOT])]),
];
console.log(`\n${steps.map(({ what, isGood }) => `${isGood ? 'ok ' : 'BAD'} ${what}`).join('\n')}`);
if (!steps.every(({ isGood }) => isGood)) process.exitCode = 1;
