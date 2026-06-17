import "@testing-library/jest-dom/vitest";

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
