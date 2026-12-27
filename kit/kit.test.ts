import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { type Board, itemsOf } from './board';
import { PARTS } from '../parts/index';

/** The kit serves every board, so it may not know any of them. */
const KIT = fileURLToPath(new URL('.', import.meta.url));
const FILES = readdirSync(KIT, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.endsWith('.ts'))
  .map((name) => ({
    name: name.replaceAll(sep, '/'),
    text: readFileSync(join(KIT, name), 'utf8'),
  }));
const PLACE = join(KIT, '../boards');
const FOLDERS = readdirSync(PLACE).filter((name) => existsSync(join(PLACE, name, 'board.ts')));
const BOARDS = await Promise.all(
  FOLDERS.map(async (folder) => {
    const { BOARD } = (await import(`../boards/${folder}/board.ts`)) as Readonly<{ BOARD: Board }>;
    return { folder, board: BOARD };
  }),
);

/** The first folder on the way from the root of the repo. */
const topOf = (path: string) => relative(join(KIT, '..'), join(KIT, path)).split(sep)[0] ?? '';

test('there is something to look at', () => {
  expect(FILES.length).toBeGreaterThan(20);
  expect(BOARDS.length).toBeGreaterThan(0);
});
test.each(FILES)('kit/$name only takes from the kit and the parts', ({ name, text }) => {
  const from = [...text.matchAll(/(?:from|import) '([^']+)'/g)].map(([, path = '']) => path);
  const outside = from.filter((path) =>
    path.startsWith('.')
      ? !['kit', 'parts'].includes(topOf(join(dirname(name), path)))
      : !/^(node|bun):|^vitest$/.test(path),
  );
  expect(outside).toEqual([]);
});
test.each(BOARDS)(
  'no word of the kit is a net, a part or a name of $folder',
  ({ folder, board }) => {
    const items = itemsOf(board);
    // These are contacts of a part, whatever they are joined to.
    const general = new Set(['GND', ...PARTS.flatMap(({ pins }) => pins)]);
    const nets = items.flatMap(({ nets: all }) => Object.values(all)).filter((net) => net !== null);
    const words = new Set([...nets.filter((net) => !general.has(net)), folder, board.project]);
    const parts = new Set(items.map(({ name }) => name));
    const found = FILES.filter(({ name }) => !name.endsWith('.test.ts')).flatMap(({ name, text }) =>
      [
        ...(text.match(/[A-Za-z][w-]*/g) ?? []).filter((word) => words.has(word)),
        ...[...text.matchAll(/'([A-Z]+d+)'/g)]
          .map(([, word = '']) => word)
          .filter((word) => parts.has(word)),
      ].map((word) => `${name}: ${word}`),
    );
    expect(found).toEqual([]);
  },
);
