import './browser.js';
import './router.js';
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useForm } from '../../src/react.js';

export async function createForm(...args) {
    const root = createRoot(document.createElement('div'));
    let form;

    function Component() {
        form = useForm(...args);

        return null;
    }

    await act(() => root.render(createElement(StrictMode, null, createElement(Component))));

    return {
        get form() {
            return form;
        },
        data: () => structuredClone(form.data),
        set: (field, value) => form.setData(field, value),
        setDefaults: (...change) => form.setDefaults(...change),
        async run(callback) {
            let result;

            await act(async () => {
                result = await callback();
            });

            return result;
        },
    };
}

export const rememberedState = (data) => ({ key: 'edit:data', value: data });
