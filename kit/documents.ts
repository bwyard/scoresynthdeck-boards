import { readFile, writeFile } from 'node:fs/promises';
import type { Item } from './item';

/**
 * The parts of a document that come from the code: tables between two marks, and the picture. The file `documents.ts` of a
 * board says which, and a test fails when they are old.
 */
export const partTable = (all: readonly Item[]) => {
  const real = all.filter(({ name, isLeftOut }) => !name.startsWith('TP') && isLeftOut !== true);
  const numbers = [...new Set(real.map(({ part }) => part.number))];
  return [
    '| Part | How many | Where |',
    '|---|---|---|',
    ...numbers.map((number) => {
      const items = real.filter(({ part }) => part.number === number);
      const { sheet = '', sheetSays } = items[0]?.part ?? {};
      const more = sheetSays === undefined ? '' : ` (${sheetSays})`;
      const names = items.map(({ name }) => name).toSorted((a, b) => a.localeCompare(b, 'en'));
      return `| [${number}](${sheet})${more} | ${String(items.length)} | ${names.join(', ')} |`;
    }),
  ];
};
/** Places that stay empty. They are not in the list of parts and not in its price. */
export const emptyTable = (items: readonly Item[]) => [
  '| Place | Part, only if it is needed |',
  '|---|---|',
  ...items
    .filter(({ isLeftOut }) => isLeftOut === true)
    .map(({ name, value = '', part }) => `| ${name} | [${part.number}](${part.sheet}), ${value} |`),
];

export type Tables = Readonly<Record<string, () => readonly string[]>>;
const filled = (tables: Tables, text: string) =>
  text.replaceAll(
    /<!-- (\w+), from the code -->\n[\s\S]*?<!-- end -->/g,
    (_, name: string) =>
      `<!-- ${name}, from the code -->\n${(tables[name]?.() ?? []).join('\n')}\n<!-- end -->`,
  );
/** What a board has in the folder of the documents. */
export type Documents = Readonly<{
  folder: URL;
  pages: readonly string[];
  tables: Tables;
  picture: Readonly<{ name: string; svg: () => string }>;
}>;
/** Name, what is there, and what should be. */
export const documentsOf = async ({ folder, pages, tables, picture }: Documents) => {
  const texts = await Promise.all(
    pages.map(async (name) => {
      const is = await readFile(new URL(name, folder), 'utf8');
      return { name, is, wanted: filled(tables, is) };
    }),
  );
  const { name, svg } = picture;
  const is = await readFile(new URL(name, folder), 'utf8').catch(() => '');
  return [...texts, { name, is, wanted: svg() }];
};
export const writeDocuments = async (documents: Documents) => {
  const all = await documentsOf(documents);
  await Promise.all(
    all.map(({ name, wanted }) => writeFile(new URL(name, documents.folder), wanted)),
  );
};
