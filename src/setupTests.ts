import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// Configure testing library for React 18
configure({
  asyncUtilTimeout: 1000,
  // This enables React 18's concurrent features in tests
  reactStrictMode: true,
});

// Suppress React 18 act warnings in tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: The current testing environment is not configured to support act')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});
