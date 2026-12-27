import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { type Board, itemsOf } from './board';
import { strangersIn } from './checks/strangers';

/** The kit serves every board, so it may not know any of them. */
const KIT = fileURLToPath(new URL('.', import.meta.url));
const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.ts'))
    .map((name) => ({
      name: name.replaceAll(sep, '/'),
      text: readFileSync(join(folder, name), 'utf8'),
    }));
const FILES = filesIn(KIT);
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
test.each(FILES)(
  'kit/$name only takes from the kit, the parts and the factories',
  ({ name, text }) => {
    const from = [...text.matchAll(/(?:from|import) '([^']+)'/g)].map(([, path = '']) => path);
    const outside = from.filter((path) =>
      path.startsWith('.')
        ? !['kit', 'parts', 'fabs'].includes(topOf(join(dirname(name), path)))
        : !/^(node|bun):|^vitest$/.test(path),
    );
    expect(outside).toEqual([]);
  },
);
test.each(BOARDS)('no word of the kit and the parts belongs to $folder', ({ folder, board }) => {
  const found = [...FILES, ...filesIn(join(KIT, '../parts'))]
    .filter(({ name }) => !name.endsWith('.test.ts'))
    .flatMap(({ name, text }) =>
      strangersIn(text, folder, board).map((word) => `${name}: ${word}`),
    );
  expect(found).toEqual([]);
});
test.each(BOARDS)('a name, a net and a part of $folder would be found', ({ folder, board }) => {
  const [part, other] = itemsOf(board).map(({ name }) => name);
  const nets = itemsOf(board).flatMap((item) => Object.values(item.nets));
  const net = nets.find((name) => name?.includes('_')) ?? nets[0] ?? '';
  const text = `// For ${folder}\nconst a = ['${part ?? ''}', '${other ?? ''}', '${net}'];`;
  expect(strangersIn(text, folder, board)).toEqual([folder, net, part, other]);
});
