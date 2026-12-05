import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv:['<rootDir>/src/test-utils/setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[tj]s?(x)'],
  // Keep sibling session worktrees (e.g. .claude/worktrees) out of test discovery.
  testPathIgnorePatterns: ['/node_modules/', '/.next/', '/.claude/', '/coverage/'],
  modulePathIgnorePatterns: ['/\.claude/worktrees/', '/\.next/'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/app/**',
  ],
};

export default config;
