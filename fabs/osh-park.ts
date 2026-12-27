import type { Fab } from './fab';

export const OSH_PARK: Fab = {
  name: 'OSH Park',
  link: 'https://docs.oshpark.com/services/four-layer/',
  read: '2026-12-27',
  ...{ track: 0.127, hole: 0.254, ring: 0.1, edge: 0.38 },
};
