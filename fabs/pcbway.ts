import type { Fab } from './fab';

export const PCBWAY: Fab = {
  name: 'PCBWay',
  link: 'https://www.pcbway.com/capabilities.html',
  read: '2026-12-27',
  ...{ track: 0.1, hole: 0.15, ring: 0.15, edge: 0.25 },
  open: 'Holes below 0.2 mm cost more. The edge is from its table for special boards.',
};
