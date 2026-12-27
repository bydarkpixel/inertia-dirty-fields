import './browser.js';
import './router.js';
import { set } from 'es-toolkit/compat';
import { effectScope, nextTick, toRaw } from 'vue';
import { useForm } from '../../src/vue.js';

export async function createForm(...args) {
    const form = effectScope(true).run(() => useForm(...args));

    return {
        get form() {
            return form;
        },
        data: () => structuredClone(deepRaw(form.data())),
        set: (field, value) => set(form, field, value),
        setDefaults: (...change) => form.defaults(...change),
        async run(callback) {
            const result = await callback();

            // Inertia checks `isDirty` again only when something in the form changes.
            form.recentlySuccessful = !form.recentlySuccessful;
            await nextTick();

            return result;
        },
    };
}

export const rememberedState = (data) => ({ key: 'edit', value: { data, errors: {} } });

function deepRaw(value) {
    if (Array.isArray(value)) {
        return value.map(deepRaw);
    }

    if (value && Object.getPrototypeOf(toRaw(value)) === Object.prototype) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, deepRaw(item)]));
    }

    return toRaw(value);
}
