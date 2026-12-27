import type { Fab } from './fab';

export const JLCPCB: Fab = {
  name: 'JLCPCB',
  link: 'https://jlcpcb.com/capabilities/pcb-capabilities',
  read: '2026-12-27',
  ...{ track: 0.09, hole: 0.15, ring: 0.05, edge: 0.2 },
  open: 'The ring comes from its sizes of vias. It asks for 0.075 mm where there is room, and 0.4 mm to a V-cut.',
};
