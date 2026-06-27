import "@testing-library/jest-dom/vitest";

/** VITE_API_URL must be set before env.ts is imported in tests. */
process.env.VITE_API_URL = "http://localhost:3000/api/v1";

/**
 * Mock window.matchMedia for JSDOM (used by ThemeProvider).
 * JSDOM doesn't implement matchMedia, so we provide a stub.
 */
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
