import '@testing-library/jest-dom/vitest';

// jsdom doesn't include EventSource — mock it for tests that use NotificationBell
if (typeof EventSource === 'undefined') {
  class MockEventSource {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSED = 2;
    readyState = MockEventSource.CONNECTING;
    onopen: (() => void) | null = null;
    onmessage: ((e: MessageEvent) => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(_url: string, _opts?: EventSourceInit) {}
    close() { this.readyState = MockEventSource.CLOSED; }
    addEventListener() {}
    removeEventListener() {}
    dispatchEvent() { return true; }
  }
  (globalThis as Record<string, unknown>).EventSource = MockEventSource;
}
