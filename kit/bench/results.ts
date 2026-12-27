import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import type { Item } from '../item';
import type { Check } from './checks';
import type { Finding } from './finding';

/** What the last run of the bench of a board found. It is in the repo, so the tests can read it on a PC without KiCad. */
export type Results = Readonly<{
  /** Of everything that the results depend on. */
  made: string;
  checks: readonly Check[];
  findings: readonly Finding[];
}>;
/** Less than a millionth is nothing. */
const short = (_: string, value: unknown) =>
  typeof value === 'number' ? (Math.abs(value) < 1e-6 ? 0 : Number(value.toPrecision(4))) : value;
export const written = (results: Results) => `${JSON.stringify(results, short, 2)}\n`;

const read = (file: URL) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
/** All code in a folder, in a fixed order. */
const codeIn = (folder: URL) =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .toSorted((a, b) => (a < b ? -1 : 1))
    .map((name) => read(new URL(name, folder)));
/** Changes with every part, value and net of the board, with its limits, and with the bench. */
export const fingerprintOf = (
  items: readonly Item[],
  from: Readonly<{ files: readonly URL[]; bench: URL }>,
) => {
  const circuit = items.map(({ name, part, value, nets }) => [name, part.number, value, nets]);
  const words = [
    ...[JSON.stringify(circuit), ...from.files.map(read)],
    ...[...codeIn(new URL('.', import.meta.url)), ...codeIn(from.bench)],
  ];
  return createHash('sha256').update(words.join('\n')).digest('hex');
};
