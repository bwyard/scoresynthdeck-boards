import { expect, test } from 'vitest';
import { type Board, itemsOf, screwsOf } from '../board';
import { roomOf } from '../item';
import { boardNode, namesOf, stampBox } from '../kicad/pcb';
import { schematics, symbolLibrary } from '../kicad/schematic';
import { write } from '../kicad/text';
import type { Box } from '../part';

/** Room between two rectangles, or how deep they are in each other when it is below zero. */
export const between = ([al, ab, ar, at]: Box, [bl, bb, br, bt]: Box) =>
  Math.max(Math.max(al, bl) - Math.min(ar, br), Math.max(ab, bb) - Math.min(at, bt));
export const square = ([x, y]: readonly [number, number, number?], half: number): Box => [
  ...([x - half, y - half] as const),
  ...([x + half, y + half] as const),
];

/** What has to be right on every board. Each board calls this from its own tests. */
export const testBoard = (board: Board) => {
  const items = itemsOf(board);
  const { size, marks } = board;

  test('the files are those of KiCad 10, and have the revision of the board', () => {
    const next = { ...board, revision: '7.3' };
    // One page is enough, the others are made in the same way.
    const pages = schematics({ ...next, pages: board.pages.slice(0, 1) }).map(([, node]) => node);
    const sheets = [...pages, boardNode(next)].map((node) => write(node));
    const found = (texts: readonly string[], words: RegExp) =>
      texts.map((text) => words.exec(text)?.[1]);
    const all = [...sheets, write(symbolLibrary(next))];
    expect(found(all, /generator_version "([^"]*)"/)).toEqual(all.map(() => '10.0'));
    expect(found(sheets, /rev "([^"]*)"/)).toEqual(sheets.map(() => '7.3'));
  });

  test('every part has its own name, and every contact is connected or left open on purpose', () => {
    expect(new Set(items.map(({ name }) => name)).size).toBe(items.length);
    expect(items.map(({ name, nets }) => [name, Object.keys(nets).toSorted()])).toEqual(
      items.map(({ name, part }) => [name, part.pins.toSorted()]),
    );
  });

  test('no net ends at a single contact', () => {
    const nets = items.flatMap((item) => Object.values(item.nets)).filter((net) => net !== null);
    const alone = [...new Set(nets)].filter((net) => nets.indexOf(net) === nets.lastIndexOf(net));
    expect(alone).toEqual([]);
  });

  test('names of nets are all written the same way', () => {
    const nets = items.flatMap(({ nets: all }) => Object.values(all));
    expect(
      nets.filter((net) => net !== null && !/^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/.test(net)),
    ).toEqual([]);
  });

  test('0.2 mm of copper or more around every hole for a contact, where the factory asks for 0.15', () => {
    const thin = items.flatMap(({ name, part }) =>
      part.pads
        .filter(([, , , width, height, drill]) =>
          drill === undefined ? false : (Math.min(width, height) - drill) / 2 < 0.2,
        )
        .map(([pin]) => `${name} ${pin}`),
    );
    expect(thin).toEqual([]);
  });

  test('every chip, relay, diode, transistor, plug and test point has its name or use printed beside it', () => {
    const printed = namesOf(board).map(({ name }) => name);
    const wanted = items.filter(({ name }) => /^(U|K|D|Q|X|J|TP)\d/.test(name));
    expect(wanted.filter(({ name }) => !printed.includes(name)).map(({ name }) => name)).toEqual(
      [],
    );
  });

  /** The rooms of KiCad already leave 0.25 mm around each part. This is on top of it, for the iron and a probe. */
  const GAP = 0.25;
  test('no part is in the room of another one, and there is 0.25 mm between those rooms', () => {
    const both = items.flatMap((a, i) =>
      items
        .slice(i + 1)
        .filter((b) => between(roomOf(a), roomOf(b)) < GAP - 1e-6)
        .map((b) => `${a.name} ${b.name}`),
    );
    expect(both).toEqual([]);
  });

  test('every part is on the board, and clear of the screws and the marks', () => {
    const [x, y] = [size.width / 2, size.height / 2];
    const isOutside = ([left, bottom, right, top]: Box) =>
      left < 0.5 - x || right > x - 0.5 || bottom < 0.5 - y || top > y - 0.5;
    // The head of an M2.5 screw is 5 mm wide. A mark has 0.5 mm of bare board around it.
    const taken = [
      ...screwsOf(board).map((at) => square(at, 3)),
      ...marks.map((at) => square(at, 1.25)),
    ];
    const wrong = items.filter((item) => {
      const room = roomOf(item);
      return isOutside(room) || taken.some((other) => between(room, other) < 0);
    });
    expect(wrong.map(({ name }) => name)).toEqual([]);
  });

  test('name and revision are printed on the board, where no part, screw or mark is', () => {
    const [x, y] = [size.width / 2 - 0.4, size.height / 2 - 0.4];
    const [left, bottom, right, top] = stampBox(board);
    expect(Math.min(left + x, bottom + y, x - right, y - top)).toBeGreaterThan(0);
    const taken = [
      ...items.map((item) => [item.name, roomOf(item)] as const),
      ...screwsOf(board).map((at) => ['screw', square(at, 3)] as const),
      ...marks.map((at) => ['mark', square(at, 1.25)] as const),
    ];
    const below = taken.filter(([, box]) => between(stampBox(board), box) < 0.1);
    expect(below.map(([name]) => name)).toEqual([]);
  });

  test('every exception names parts of this board', () => {
    const { exceptions = [] } = board;
    const wanted = exceptions.flatMap(({ parts }) => parts);
    expect(wanted.filter((part) => !items.some(({ name }) => name === part))).toEqual([]);
  });

  test('three marks for the machine, clear of the edge, that look different when the board is turned', () => {
    expect(marks).toHaveLength(3);
    const turned = marks.map(([x, y]) => [-x, -y] as const);
    const isSame = turned.every(([x, y]) => marks.some(([a, b]) => Math.hypot(a - x, b - y) < 5));
    expect(isSame).toBe(false);
    // The factory wants 3.85 mm to the edge.
    expect(
      marks.every(
        ([x, y]) => size.width / 2 - Math.abs(x) >= 3.85 && size.height / 2 - Math.abs(y) >= 3.85,
      ),
    ).toBe(true);
  });
};
