import '@testing-library/jest-dom';

Object.defineProperty(window, 'scrollTo', {
  value: jest.fn(),
  writable: true,
});

if (typeof globalThis.fetch !== 'function') {
  globalThis.fetch = jest.fn() as typeof fetch;
}

