import { expect, test } from 'vitest';
import { boardsFor, filesBetween } from './changed';

const ALL = ['one', 'two'];
test.each([
  [['boards/one/board.ts'], ['one']],
  [['boards/one/board.ts', 'boards/two/circuit/pages.ts'], ALL],
  [['boards/one/board.ts', 'kit/part.ts'], ALL],
  [['parts/plug.ts'], ALL],
  [['pnpm-lock.yaml'], ALL],
  [['README.md', 'boards/one/why.md'], []],
  [[], []],
  [['?'], ALL],
])('%j is about %j', (files, wanted) => {
  expect(boardsFor(files, ALL)).toEqual(wanted);
});
test('when git does not know a commit, all boards are checked', () => {
  expect(filesBetween('no-such-commit', 'HEAD')).toEqual(['?']);
});
