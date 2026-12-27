import { expect, test } from 'vitest';
import { testBoard } from '../../kit/checks/board';
import { BOARD } from './board';
import { ITEMS } from './circuit/converter';

testBoard(BOARD);

test('the board with its plugs is not higher than the case allows', () => {
  const [board, below, most] = [1.6, 3.4, 17];
  expect(board + below + Math.max(...ITEMS.map(({ part }) => part.height))).toBeLessThan(most);
});
