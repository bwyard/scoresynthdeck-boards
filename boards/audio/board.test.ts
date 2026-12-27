import { expect, test } from 'vitest';
import { makersFor } from '../../fabs/limits';
import { testBoard } from '../../kit/checks/board';
import { BOARD } from './board';
import { ITEMS } from './circuit/converter';

testBoard(BOARD);

test('one factory of the four can make the small holes below six chips, as docs/open.md says', () => {
  const [fine] = BOARD.exceptions ?? [];
  expect(fine?.parts.toSorted()).toEqual(['U1', 'U11', 'U12', 'U2', 'U20', 'U3']);
  expect(makersFor(BOARD.exceptions ?? []).map(({ name }) => name)).toEqual(['JLCPCB']);
});

test('the board with its plugs is not higher than the case allows', () => {
  const [board, below, most] = [1.6, 3.4, 17];
  expect(board + below + Math.max(...ITEMS.map(({ part }) => part.height))).toBeLessThan(most);
});
