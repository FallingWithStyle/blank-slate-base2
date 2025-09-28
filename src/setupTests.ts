import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// Configure testing library for React 18
configure({
  asyncUtilTimeout: 1000,
  // This enables React 18's concurrent features in tests
  reactStrictMode: true,
});

// Mock Performance API for tests
Object.defineProperty(window, 'performance', {
  value: {
    now: jest.fn(() => Date.now()),
    getEntriesByType: jest.fn(() => []),
    getEntriesByName: jest.fn(() => []),
    mark: jest.fn(),
    measure: jest.fn(),
    clearMarks: jest.fn(),
    clearMeasures: jest.fn(),
    getEntries: jest.fn(() => []),
    toJSON: jest.fn(() => ({})),
  },
  writable: true,
});

// Mock IntersectionObserver for tests
global.IntersectionObserver = jest.fn().mockImplementation((callback) => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Mock ResizeObserver for tests
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Suppress React 18 act warnings in tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('Warning: The current testing environment is not configured to support act') ||
       args[0].includes('Warning: An update to') ||
       args[0].includes('Error collecting performance metrics'))
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});
