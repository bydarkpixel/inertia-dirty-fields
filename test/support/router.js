import { router } from '@inertiajs/core';

const remembered = new Map();

/** Stands in for the server: keeps the last request, so that a test can answer it. */
export const server = {
    requests: [],
    remembered,
    get last() {
        return this.requests.at(-1);
    },
    async succeed() {
        await this.last.options.onBefore?.({});
        await this.last.options.onStart?.({});
        await this.last.options.onSuccess?.({ props: {} });
        await this.last.options.onFinish?.({});
    },
    async fail(errors) {
        await this.last.options.onStart?.({});
        await this.last.options.onError?.(errors);
        await this.last.options.onFinish?.({});
    },
};

for (const method of ['get', 'post', 'put', 'patch', 'query']) {
    if (method in router) {
        router[method] = (url, data, options) => server.requests.push({ method, url, data, options });
    }
}

router.delete = (url, { data, ...options }) => server.requests.push({ method: 'delete', url, data, options });
router.restore = (key) => structuredClone(remembered.get(key));
router.remember = (data, key) => remembered.set(key, structuredClone(data));
