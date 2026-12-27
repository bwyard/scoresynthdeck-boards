import { defineConfig } from 'vitest/config';

// Four at a time, so that the computer stays usable.
export default defineConfig({ test: { maxWorkers: 4, testTimeout: 30_000 } });
