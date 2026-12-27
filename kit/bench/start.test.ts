import { expect, test } from 'vitest';
import { startOf } from './start';

const FROM = { script: 'work/a.sp', path: '/usr/bin' };

test('a program gets the commands in a file, and its folders as they are', () => {
  const start = startOf({ kind: 'program', file: 'ngspice' }, ['tran 1u 1m'], {
    ...FROM,
    delimiter: ':',
  });
  expect(start).toMatchObject({ program: 'ngspice', args: ['-b', 'work/a.sp'], path: '/usr/bin' });
  expect(start.script.split('\n')).toEqual(
    expect.arrayContaining(['.control', 'tran 1u 1m', 'quit 0']),
  );
});
test.each([';', ':'])(
  'the library gets its folder in front, split by %s as the system does it',
  (delimiter) => {
    const start = startOf({ kind: 'library', home: '/kicad' }, ['tran 1u 1m'], {
      ...FROM,
      delimiter,
    });
    expect(start.path).toBe(`/kicad/bin${delimiter}/usr/bin`);
    expect(start.args.slice(1)).toEqual(expect.arrayContaining(['/kicad', 'tran 1u 1m']));
  },
);
