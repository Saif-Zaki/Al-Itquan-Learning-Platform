import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/__test__'],
  testMatch: ['**/*.test.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/__test__/setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(png|jpg|jpeg|svg|css)$': '<rootDir>/__test__/__mocks__/fileMock.cjs',
  },
  transform: {
    '^.+\\.[tj]sx?$': [
      'babel-jest',
      {
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-react', { runtime: 'automatic' }],
          '@babel/preset-typescript',
        ],
        plugins: [path.join(__dirname, '__test__/importMetaPlugin.cjs')],
      },
    ],
  },
  collectCoverageFrom: [
    'src/api.ts',
    'src/i18n.ts',
    'src/App.tsx',
    'src/data/surahs.ts',
    'src/components/ui.tsx',
    'src/components/Navbar.tsx',
    'src/components/Footer.tsx',
    'src/components/dashboard/helpers.ts',
  ],
};
