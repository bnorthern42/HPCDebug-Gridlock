import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    passWithNoTests: false,
    fileParallelism: false,
    sequence: {shuffle: false},
    restoreMocks: true,
    projects: ['unit', 'integration'].map((name) => ({
      extends: true,
      test: {
        name,
        environment: 'node',
        include: [`tests/${name}/**/*.test.js`],
      },
    })),
  },
});
