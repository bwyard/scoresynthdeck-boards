import { OURS } from '../../fabs/limits';
import { type Area, type Board, itemsOf, type Layer, type Track, type Via } from '../board';
import { idOf, type Node, text } from './text';

/** Writes the copper between the parts: wires, vias, and whole areas. */
export type Spot = readonly [x: number, y: number];
/** The middle of our boards is 0,0 with y upwards. This is where that is on KiCad's sheet. */
const MIDDLE = [148, 105] as const;
export const onSheet = ([x, y]: readonly number[]) =>
  [MIDDLE[0] + (x ?? 0), MIDDLE[1] - (y ?? 0)] as const;

type Net = (net: string) => Node;
type On = (layer: Layer) => Node;
const trackNodes = (net: Net, on: On, track: Track): readonly Node[] =>
  track.points.slice(1).map((to, i): Node => {
    const from = track.points[i] ?? to;
    return [
      ...['segment', ['start', ...onSheet(from)], ['end', ...onSheet(to)], ['width', track.width]],
      ...[['layer', on(track.layer)], net(track.net)],
      idOf(`track ${track.layer} ${from.join()} ${to.join()}`),
    ];
  });
const viaNode = (net: Net, { net: name, at, copper = OURS.via, hole = OURS.hole }: Via): Node => [
  ...['via', ['at', ...onSheet(at)], ['size', copper], ['drill', hole]],
  ...[['layers', text('F.Cu'), text('B.Cu')], net(name)],
  idOf(`via ${at.join()}`),
];
const wholeOf = ({ size: { width, height } }: Board): readonly Spot[] => {
  const [w, h] = [width / 2, height / 2];
  return [
    [-w, -h],
    [w, -h],
    [w, h],
    [-w, h],
  ];
};
/** Only its outline. KiCad fills it, and keeps the distance to the edge and to all others. `checks/kicad.ts` asks for that. */
const areaNode = (board: Board, [net, on]: readonly [Net, On], area: Area): Node => {
  const { net: name, layer, corners = wholeOf(board) } = area;
  return [
    ...['zone', net(name), ['layer', on(layer)]],
    ...[idOf(`area ${name} ${layer} ${corners.join()}`), ['hatch', 'edge', 0.5]],
    ...[
      ['connect_pads', ['clearance', 0.2]],
      ['min_thickness', 0.2],
    ],
    // Four thin arms to each contact. Without them the copper would take the heat away from the iron.
    ['fill', 'yes', ['thermal_gap', 0.3], ['thermal_bridge_width', 0.4]],
    ['polygon', ['pts', ...corners.map((corner): Node => ['xy', ...onSheet(corner)])]],
  ];
};
export const copperNodes = (board: Board): readonly Node[] => {
  const { tracks = [], vias = [], areas = [], layers } = board;
  const known = new Set(itemsOf(board).flatMap(({ nets }) => Object.values(nets)));
  const net: Net = (name) => {
    if (!known.has(name)) throw new Error(`Copper of ${name}, and no part has that net`);
    return ['net', text(name)];
  };
  const on: On = (layer) => {
    if (layers === 2 && layer.startsWith('In'))
      throw new Error(`Copper on ${layer}, and the board has two layers`);
    return text(layer);
  };
  return [
    ...tracks.flatMap((track) => trackNodes(net, on, track)),
    ...vias.map((via) => viaNode(net, via)),
    ...areas.map((area) => areaNode(board, [net, on], area)),
  ];
};
