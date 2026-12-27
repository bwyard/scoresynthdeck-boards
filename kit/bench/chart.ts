import { at, line } from './measure';
import type { Curves } from './simulate';

/** Draws curves as SVG. The numbers behind them are in the tables of the document. */
export type Line = Readonly<{
  name: string;
  points: readonly (readonly [x: number, y: number])[];
  /** Where its name goes, in pixels from the top left of the panel. */
  label: readonly [x: number, y: number];
}>;
export type Panel = Readonly<{
  title: string;
  /** What is along the bottom and the side. */
  about: string;
  x: readonly (readonly [value: number, name: string])[];
  y: readonly (readonly [value: number, name: string])[];
  isLog?: boolean;
  lines: readonly Line[];
}>;
const SIZE = { width: 560, height: 330, left: 58, right: 20, top: 62, bottom: 34 } as const;
const COLORS = ['#257de0', '#f47230'] as const;
const INK = '#191919';
const PALE = '#666666';
const STEPS = 400;

/** The curve at evenly spaced places. */
export const pointsOf = (
  curves: Curves,
  [name, start, end]: readonly [string, number, number],
  change: (x: number, y: number) => readonly [number, number],
) => {
  const xs = line(curves, 'x').filter((x) => x >= start && x <= end);
  const every = Math.max(1, Math.floor(xs.length / STEPS));
  return xs.filter((_, i) => i % every === 0).map((x) => change(x, at(curves, name, x)));
};
const scale = (from: readonly [number, number], to: readonly [number, number], isLog = false) => {
  const turn = (value: number) => (isLog ? Math.log10(value) : value);
  const [low, high] = [turn(from[0]), turn(from[1])];
  return (value: number) => to[0] + ((turn(value) - low) / (high - low)) * (to[1] - to[0]);
};
const ends = (ticks: Panel['x']) => [ticks[0]?.[0] ?? 0, ticks.at(-1)?.[0] ?? 1] as const;
const text = (x: number, y: number, words: string, more: string) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${more}>${words}</text>`;

const panelOf = ({ title, about, x, y, isLog, lines }: Panel) => {
  const right = SIZE.width - SIZE.right;
  const bottom = SIZE.height - SIZE.bottom;
  const across = scale(ends(x), [SIZE.left, right], isLog);
  const up = scale(ends(y), [bottom, SIZE.top]);
  return [
    text(16, 24, title, `font-size="16" font-weight="600" fill="${INK}"`),
    text(16, 44, about, `font-size="12" fill="${PALE}"`),
    ...y.map(
      ([value, name]) =>
        `<line x1="${String(SIZE.left)}" x2="${String(right)}" y1="${up(value).toFixed(1)}" y2="${up(value).toFixed(1)}" stroke="#e3e3e3"/>` +
        text(SIZE.left - 8, up(value) + 4, name, `font-size="12" fill="${PALE}" text-anchor="end"`),
    ),
    ...x.map(([value, name]) =>
      text(across(value), bottom + 20, name, `font-size="12" fill="${PALE}" text-anchor="middle"`),
    ),
    ...lines.map(({ points, name, label }, i) => {
      const color = COLORS[i] ?? INK;
      const path = points.map(([a, b]) => `${across(a).toFixed(1)},${up(b).toFixed(1)}`).join(' ');
      const [lx, ly] = label;
      const key = `<line x1="${String(lx)}" x2="${String(lx + 16)}" y1="${String(ly - 4)}" y2="${String(ly - 4)}" stroke="${color}" stroke-width="3"/>`;
      return `<polyline points="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>${
        lines.length > 1 ? key + text(lx + 22, ly, name, `font-size="13" fill="${INK}"`) : ''
      }`;
    }),
  ].join('\n');
};
/** Two next to each other. */
export const chart = (title: string, panels: readonly Panel[]) => {
  const rows = Math.ceil(panels.length / 2);
  const all = panels.map(
    (panel, i) =>
      `<g transform="translate(${String((i % 2) * SIZE.width)} ${String(Math.floor(i / 2) * SIZE.height)})">\n${panelOf(panel)}\n</g>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(2 * SIZE.width)} ${String(rows * SIZE.height)}" font-family="sans-serif">
<title>${title}</title>
<rect width="100%" height="100%" fill="#fff"/>
${all.join('\n')}
</svg>
`;
};
