import { router, useForm as useInertiaForm } from '@inertiajs/react';
import { cloneDeep } from 'es-toolkit';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
    addSuccessCallback,
    changeDefaults,
    findDirtyFields,
    hasDirty,
    pickDirty,
    refreshDefaults,
    replaceDataArgument,
} from './dirty.js';

// `query` exists since Inertia 3.
const submitMethods = ['get', 'post', 'put', 'patch', 'delete', 'query'].filter((method) => method in router);

/** Inertia's `useForm()` with `form.dirtyFields`, `form.hasDirty()` and `form.getDirty()`. */
export function useForm(...args) {
    const resolvedData = useRef();

    const form = useInertiaForm(
        ...replaceDataArgument(args, (data) => {
            if (typeof data !== 'function') {
                resolvedData.current = data;

                return data;
            }

            return () => {
                resolvedData.current = data();

                return resolvedData.current;
            };
        }),
    );

    const [defaults, setDefaultsState] = useState(() => cloneDeep(resolvedData.current ?? form.data));
    const defaultsRef = useRef(defaults);
    const defaultsCalled = useRef(false);

    const { data, setData, setDefaults, reset, submit, clearErrors } = form;

    // The ref keeps the newest value for callbacks that were created in an earlier render.
    const updateDefaults = useCallback((newDefaults) => {
        defaultsRef.current = newDefaults;
        setDefaultsState(newDefaults);
    }, []);

    // Inertia gives its newest data, also before the next render, only to a callback of `setData()`.
    const takeDataAsDefaults = useCallback(() => {
        setData((currentData) => {
            updateDefaults(cloneDeep(currentData));

            return currentData;
        });
    }, [setData, updateDefaults]);

    const trackedSetDefaults = useCallback(
        (...change) => {
            setDefaults(...change);
            defaultsCalled.current = true;

            if (change[0] === undefined) {
                takeDataAsDefaults();

                return;
            }

            updateDefaults(changeDefaults(defaultsRef.current, ...change));
        },
        [setDefaults, updateDefaults, takeDataAsDefaults],
    );

    const trackedReset = useCallback(
        (...fields) => {
            resolvedData.current = undefined;
            reset(...fields);

            if (resolvedData.current) {
                updateDefaults(refreshDefaults(defaultsRef.current, resolvedData.current, fields));
            }
        },
        [reset, updateDefaults],
    );

    const trackedSubmit = useCallback(
        (...submitArgs) => {
            defaultsCalled.current = false;

            return submit(
                ...addSuccessCallback(submitArgs, () => {
                    if (!defaultsCalled.current) {
                        takeDataAsDefaults();
                    }
                }),
            );
        },
        [submit, takeDataAsDefaults],
    );

    const trackedMethods = useMemo(
        () => ({
            setDefaults: trackedSetDefaults,
            reset: trackedReset,
            resetAndClearErrors: (...fields) => {
                trackedReset(...fields);
                clearErrors(...fields);
            },
            submit: trackedSubmit,
            ...Object.fromEntries(
                submitMethods.map((method) => [method, (url, options) => trackedSubmit(method, url, options)]),
            ),
        }),
        [trackedSetDefaults, trackedReset, trackedSubmit, clearErrors],
    );

    const dirtyFields = useMemo(() => findDirtyFields(data, defaults), [data, defaults]);

    // Inertia makes a new form object in each render, and its chained methods return this object.
    return Object.assign(form, trackedMethods, {
        dirtyFields,
        hasDirty: (...fields) => hasDirty(data, defaults, fields),
        getDirty: (values = data) => pickDirty(values, defaultsRef.current),
    });
}
