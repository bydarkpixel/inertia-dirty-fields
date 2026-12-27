import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><html lang="en"><body></body></html>', { url: 'https://example.com' });

for (const name of ['document', 'location', 'history', 'HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent']) {
    globalThis[name] = window[name];
}

window.performance.getEntriesByType = () => [];
globalThis.window = window;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
