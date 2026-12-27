import { type Board, screwsOf } from './board';
import { type Item, onBoard, roomOf } from './item';
import type { Box } from './part';

/** A picture of a board for its documents: every part with its name and contact 1, in the colour of its group. */
const SCALE = 10;
const EDGE = 2;
const LIST = 47;
type Spot = readonly [x: number, y: number];
/** From the middle of the board, y upwards, to the picture. */
type To = (x: number, y: number) => Spot;
const n = (value: number) => String(Math.round(value * 10) / 10);
const safe = (words: string) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/** Neighbours in the list are far from each other in colour. */
const hueOf = (i: number) => (i * 137) % 360;
const pale = (i: number) => `hsl(${String(hueOf(i))} 75% 86%)`;
const dark = (i: number) => `hsl(${String(hueOf(i))} 80% 27%)`;

type Shape = Readonly<{ fill: string; line: string; thick: number }>;
const rectangle = (at: To, [l, b, r, t]: Box, { fill, line, thick }: Shape) => {
  const [x, y] = at(l, t);
  return `<rect x="${n(x)}" y="${n(y)}" width="${n((r - l) * SCALE)}" height="${n((t - b) * SCALE)}" rx="2" fill="${fill}" stroke="${line}" stroke-width="${String(thick)}"/>`;
};
const circle = (at: To, [x, y]: Spot, radius: number, fill: string) => {
  const [cx, cy] = at(x, y);
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(radius * SCALE)}" fill="${fill}"/>`;
};
type Words = Readonly<{
  size: number;
  colour: string;
  turn?: boolean;
  anchor?: 'start' | 'middle';
}>;
const write = (at: To, words: string, [x, y]: Spot, look: Words) => {
  const { size, colour, turn = false, anchor = 'middle' } = look;
  const [px, py] = at(x, y);
  const turned = turn ? ` transform="rotate(-90 ${n(px)} ${n(py)})"` : '';
  return `<text x="${n(px)}" y="${n(py)}" font-size="${n(size * SCALE)}" fill="${colour}" text-anchor="${anchor}" dominant-baseline="central"${turned}>${safe(words)}</text>`;
};

const nameSize = (name: string, long: number, short: number) =>
  Math.min(short * 0.72, long / (name.length * 0.66), 2.4);
/** Only a large chip has room for its number too. */
const isLarge = ({ name, part }: Item) => /^[UX]/.test(name) && part.pins.length > 13;
const wordsOf = (item: Item) => {
  const { name, part, says = '' } = item;
  if (name.startsWith('TP')) return says;
  if (name.startsWith('J')) return `${name} ${says}`;
  return isLarge(item) ? `${name} ${part.number}` : name;
};
const drawPart = (at: To, item: Item, i: number) => {
  const box = roomOf(item);
  const [l, b, r, t] = box;
  const [w, h] = [r - l, t - b];
  const isTurned = h > w;
  const words = wordsOf(item);
  const [, x, y] = item.part.pads[0] ?? ['1', 0, 0, 0, 0];
  const [px, py] = onBoard(item.at, [x, y]);
  const isShown = item.part.isPolar === true || item.part.pins.length > 2;
  return [
    rectangle(at, box, { fill: pale(i), line: dark(i), thick: 1 }),
    ...(isShown ? [circle(at, [px, py], 0.3, '#c00')] : []),
    write(at, words, [(l + r) / 2, (b + t) / 2], {
      ...{ size: nameSize(words, Math.max(w, h), Math.min(w, h)), colour: '#111', turn: isTurned },
    }),
  ].join('');
};

const biggest = (items: readonly Item[]) =>
  items
    .map(roomOf)
    .toSorted((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0];
/** The number of the group sits at the corner of its largest part. */
const badge = (at: To, items: readonly Item[], i: number) => {
  const [l, , , t] = biggest(items) ?? [0, 0, 0, 0];
  return [
    circle(at, [l - 0.3, t + 0.3], 1.25, dark(i)),
    write(at, String(i + 1), [l - 0.3, t + 0.3], { size: 1.6, colour: '#fff' }),
  ].join('');
};
const inList = (at: To, [name, [w, h]]: readonly [string, Spot], i: number) => {
  const [x, y] = [w + 5, h - 6 - i * 3.7];
  return [
    circle(at, [x, y], 1.4, dark(i)),
    write(at, String(i + 1), [x, y], { size: 1.7, colour: '#fff' }),
    write(at, name, [x + 2.6, y], { size: 2.1, colour: dark(i), anchor: 'start' }),
  ].join('');
};
/** `name` is what the board is called in the title: `The converter board`. */
export const picture = (name: string, board: Board) => {
  const { size, marks, holes } = board;
  const [w, h] = [size.width / 2, size.height / 2];
  const [wide, high] = [size.width + 2 * EDGE + LIST, size.height + 2 * EDGE];
  const at: To = (x, y) => [(x + w + EDGE) * SCALE, (h + EDGE - y) * SCALE];
  const groups = Object.values(board.groups);
  const notes = ['Red dot: contact 1', 'Black: screw holes, M2.5', 'Orange: marks for the machine'];
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(wide * SCALE)} ${n(high * SCALE)}" font-family="sans-serif">`,
    `<title>${name} from above, ${String(size.width)} x ${String(size.height)} mm</title>`,
    '<rect width="100%" height="100%" fill="#fff"/>',
    rectangle(at, [-w, -h, w, h], { fill: '#f4f7f4', line: '#222', thick: 3 }),
    ...groups.flatMap((items, i) => items.map((item) => drawPart(at, item, i))),
    ...screwsOf(board).map((spot) => circle(at, spot, holes.diameter / 2, '#111')),
    ...marks.map(([x, y]) => circle(at, [x, y], 0.8, '#e08000')),
    ...groups.map((items, i) => badge(at, items, i)),
    write(at, 'Groups', [w + 3.6, h - 1.5], { size: 2.6, colour: '#111', anchor: 'start' }),
    ...Object.keys(board.groups).map((group, i) => inList(at, [group, [w, h]], i)),
    ...notes.map((note, i) =>
      write(at, note, [w + 3.6, -h + 7 - i * 2.8], { size: 1.8, colour: '#111', anchor: 'start' }),
    ),
    '</svg>',
    '',
  ].join('\n');
};
