import { router, useForm as useInertiaForm } from '@inertiajs/react';
import { isEqual } from 'es-toolkit';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    addSuccessCallbacks,
    changeDefaults,
    copyData,
    findDefaultsAfterSuccess,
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

    const [defaults, setDefaultsState] = useState(() => copyData(resolvedData.current ?? form.data));
    const defaultsRef = useRef(defaults);
    const defaultsCalled = useRef(false);
    const hasDataFunction = typeof args.at(-1) === 'function';

    const { data, setData, setDefaults, reset, submit, clearErrors } = form;

    // The ref keeps the newest value for callbacks that were created in an earlier render.
    const updateDefaults = useCallback((newDefaults) => {
        defaultsRef.current = newDefaults;
        setDefaultsState(newDefaults);
    }, []);

    // Inertia gives its newest data, also before the next render, only to a callback of `setData()`.
    const takeDataAsDefaults = useCallback(() => {
        setData((currentData) => {
            updateDefaults(copyData(currentData));

            return currentData;
        });
    }, [setData, updateDefaults]);

    const renderedData = useRef(data);

    useEffect(() => {
        renderedData.current = data;
    });

    // Inertia 2 calls back later, in the next render. Then the data of the last render has to do.
    const readData = useCallback(() => {
        let newestData = renderedData.current;

        setData((currentData) => {
            newestData = currentData;

            return currentData;
        });

        return newestData;
    }, [setData]);

    const keepLaterEdits = useCallback(
        (sent, received) => {
            // Inertia does not allow new defaults for a form whose data comes from a function.
            const setInertiaDefaults = hasDataFunction ? () => {} : setDefaults;

            // Without this call Inertia takes the current data as its defaults.
            setInertiaDefaults(copyData(sent));

            setData((current) => {
                const newDefaults = copyData(findDefaultsAfterSuccess({ sent, received, current }));

                updateDefaults(newDefaults);
                setInertiaDefaults(copyData(newDefaults));

                return current;
            });
        },
        [hasDataFunction, setData, setDefaults, updateDefaults],
    );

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
            const sent = readData();
            let received;

            defaultsCalled.current = false;

            return submit(
                ...addSuccessCallbacks(submitArgs, {
                    beforeSuccess: () => (received = readData()),
                    afterSuccess: () => {
                        if (defaultsCalled.current) {
                            return;
                        }

                        if (isEqual(received, sent)) {
                            takeDataAsDefaults();

                            return;
                        }

                        keepLaterEdits(sent, received);
                    },
                }),
            );
        },
        [submit, readData, takeDataAsDefaults, keepLaterEdits],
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
