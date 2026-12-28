import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><html lang="en"><body></body></html>', { url: 'https://example.com' });

for (const name of ['document', 'location', 'history', 'HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent']) {
    globalThis[name] = window[name];
}

window.performance.getEntriesByType = () => [];
globalThis.window = window;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });

// Node keeps the content of a file in visible properties, browsers do not. A copy made by es-toolkit,
// also inside Inertia, would break them.
globalThis.File = class extends File {
    constructor(...args) {
        super(...args);

        for (const key of Reflect.ownKeys(this)) {
            Object.defineProperty(this, key, { enumerable: false });
        }
    }
};
