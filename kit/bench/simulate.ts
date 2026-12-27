import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Runs circuits, each in a process of its own: what one leaves behind in ngspice changed the next. */
const WORK = fileURLToPath(new URL('../../out/bench', import.meta.url)).replaceAll(
  /[^/:.A-Za-z0-9_-]/g,
  '/',
);
const PROGRAM = fileURLToPath(new URL('ngspice.ts', import.meta.url));

/** One line of numbers for each name. `x` is time or pitch. */
export type Curves = Readonly<Record<string, readonly number[]>>;
export type Run = Readonly<{
  /** Like `tran 1u 10m`. */
  analysis: string;
  /** What to keep, like `v(XLR_L_HOT)`. */
  keep: readonly string[];
}>;
const tableOf = (text: string, names: readonly string[]): Curves => {
  const rows = text
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(' ').filter(Boolean).map(Number));
  return Object.fromEntries(
    ['x', ...names].map((name, i) => [name, rows.map((row) => row[i] ?? Number.NaN)]),
  );
};
/** Words of ngspice after which a result cannot be trusted. */
const BAD =
  /timestep too small|aborted|interrupted due to error|failed!|operating point failed|no such vector|not available|Error/;

/** Throws when ngspice says that anything went wrong, so there is never half a result. */
export const simulate = (name: string, netlist: string, runs: readonly Run[]) => {
  mkdirSync(WORK, { recursive: true });
  const path = `${WORK}/${name}`;
  writeFileSync(`${path}.cir`, `* ${name}\n${netlist}\n.end\n`);
  const files = runs.map((_, i) => `${path}-${String(i)}.txt`);
  files.forEach((file) => {
    rmSync(file, { force: true });
  });
  const commands = [
    `source ${path}.cir`,
    ...runs.flatMap(({ analysis, keep }, i) => [
      analysis.toLowerCase(),
      ...(analysis.startsWith('noise') ? ['setplot previous'] : []),
      `wrdata ${files[i] ?? ''} ${keep.join(' ')}`,
    ]),
  ];
  const { status, stdout, stderr } = spawnSync(process.execPath, [PROGRAM, ...commands], {
    encoding: 'utf8',
    timeout: 600_000,
  });
  writeFileSync(`${path}.log`, `${stdout}${stderr}`);
  const bad = stdout.split('\n').filter((line) => BAD.test(line));
  if (status !== 0 || bad.length > 0)
    throw new Error(`${name}: ${String(status)}\n${bad.slice(0, 5).join('\n')}\n${stderr}`);
  return runs.map(({ keep }, i) => tableOf(readFileSync(files[i] ?? '', 'utf8'), keep));
};
