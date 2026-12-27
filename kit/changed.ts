import { spawnSync } from 'node:child_process';

/** Which boards a change is about. Everything outside of the folder of one board can change all of them, but not words. */
export const boardsFor = (files: readonly string[], all: readonly string[]): readonly string[] => {
  const real = files.filter((file) => !/\.(md|svg)$/.test(file));
  const boards = new Set(real.map((file) => /^boards\/([^/]+)\//.exec(file)?.[1] ?? ''));
  return boards.has('') ? all : all.filter((name) => boards.has(name));
};
/** The names of the files that are not the same in both commits. Nothing known means that everything may have changed. */
export const filesBetween = (before: string, after: string): readonly string[] => {
  const { status, stdout } = spawnSync('git', ['diff', '--name-only', before, after], {
    encoding: 'utf8',
  });
  return status === 0 ? stdout.split('\n').filter((line) => line !== '') : ['?'];
};
