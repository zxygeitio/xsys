/** @type {import('jest').Config} */
export default {
  projects: [
    {
      displayName: 'unit',
      testEnvironment: 'jsdom',
      testMatch: ['<rootDir>/tests/unit/**/*.test.js'],
      // Use Node's native ESM - no babel transform needed
      transform: {},
      collectCoverageFrom: [
        'src/**/*.js',
        '!src/main.js',
      ],
      coverageThreshold: {
        global: {
          branches: 70,
          functions: 80,
          lines: 80,
          statements: 80,
        },
      },
    },
  ],
  moduleNameMapper: {
    '\\.svg$': '<rootDir>/tests/__mocks__/fileMock.js',
    '\\.png$': '<rootDir>/tests/__mocks__/fileMock.js',
  },
};
