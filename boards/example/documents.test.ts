import { expect, test } from 'vitest';
import { documents } from './documents';

test('the table and the picture in the document are those of the code: pnpm boards', async () => {
  const old = (await documents()).filter(({ is, wanted }) => is !== wanted);
  expect(old.map(({ name }) => name)).toEqual([]);
});
