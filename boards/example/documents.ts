import { type Documents, documentsOf, partTable, writeDocuments } from '../../kit/documents';
import { picture } from '../../kit/picture';
import { itemsOf } from '../../kit/board';
import { BOARD } from './board';

/** The table and the picture in the document of this board. `bun boards/example/documents.ts` writes them. */
const DOCUMENTS: Documents = {
  folder: new URL('.', import.meta.url),
  pages: ['requirements.md'],
  tables: { parts: () => partTable(itemsOf(BOARD)) },
  picture: { name: 'picture.svg', svg: () => picture('The example board', BOARD) },
};
export const documents = () => documentsOf(DOCUMENTS);
if (import.meta.main) await writeDocuments(DOCUMENTS);
