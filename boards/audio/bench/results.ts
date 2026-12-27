import { readFileSync } from 'node:fs';
import { fingerprintOf, type Results } from '../../../kit/bench/results';
import { ITEMS } from '../circuit/converter';
import type { Way } from './silence';

export const RESULTS = new URL('results.json', import.meta.url);
export type AllResults = Results & Readonly<{ ways: readonly Way[] }>;
export const results = () => JSON.parse(readFileSync(RESULTS, 'utf8')) as AllResults;
export const fingerprint = () =>
  fingerprintOf(ITEMS, {
    files: [
      new URL('../circuit/limits.ts', import.meta.url),
      new URL('../circuit/power.ts', import.meta.url),
    ],
    bench: new URL('.', import.meta.url),
  });
