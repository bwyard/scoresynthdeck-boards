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

type Named = Readonly<{ name: string; value: number }>;
/** How far a result may be from the one we know: this part of it, or this much. */
const PART = 0.05;
const LITTLE = 0.02;
const partOf = (old: number, value: number) =>
  Math.abs(value - old) <= LITTLE ? 0 : Math.abs(value / old - 1);
/** The number that moved most, for whoever wants to know how much room was needed. */
export const furthest = (before: readonly Named[], now: readonly Named[]) => {
  const moved = now.flatMap(({ name, value }) => {
    const old = before.find((other) => other.name === name);
    return old === undefined ? [] : [{ name, part: partOf(old.value, value) }];
  });
  const [most] = moved.toSorted((a, b) => b.part - a.part);
  return `${String(moved.length)} numbers, at most ${((most?.part ?? 0) * 100).toFixed(1)} % away: ${most?.name ?? ''}`;
};
/** What is not the same as before, in words. */
export const apart = (before: readonly Named[], now: readonly Named[]): readonly string[] =>
  now.flatMap(({ name, value }) => {
    const old = before.find((other) => other.name === name);
    if (old === undefined) return [`${name}: new`];
    const isNear = Math.abs(value - old.value) <= Math.max(LITTLE, PART * Math.abs(old.value));
    return isNear
      ? []
      : [`${name}: ${value.toPrecision(4)}, and it was ${old.value.toPrecision(4)}`];
  });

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
