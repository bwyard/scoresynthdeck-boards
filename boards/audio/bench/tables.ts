import { results } from './results';

/** What happens when the power goes, in each way. For bench.md. */
export const wayTable = () => [
  '| | Highest volt at XLR | How long | Relay is open after | 3.3 V of the converter then |',
  '|---|---|---|---|---|',
  ...results().ways.map(({ way, volt, lasts, until, supply }) => {
    const click =
      volt < 0.01 ? 'nothing | |' : `${volt.toFixed(1)} V | ${(lasts * 1e3).toFixed(1)} ms |`;
    return `| ${way} | ${click} ${(until * 1e3).toFixed(1)} ms | ${supply.toFixed(1)} V |`;
  }),
];
