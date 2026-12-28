import { useForm as useInertiaForm } from '@inertiajs/vue3';
import { isEqual } from 'es-toolkit';
import { computed, shallowRef } from 'vue';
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

const addedNames = ['dirtyFields', 'hasDirty', 'getDirty'];

/** Inertia's `useForm()` with `form.dirtyFields`, `form.hasDirty()` and `form.getDirty()`. */
export function useForm(...args) {
    let resolvedData;
    let defaultsCalled = false;

    const hasDataFunction = typeof args.at(-1) === 'function';

    const form = useInertiaForm(
        ...replaceDataArgument(args, (data) => {
            if (typeof data !== 'function') {
                resolvedData = copyData(data);

                return data;
            }

            return () => {
                resolvedData = data();

                return resolvedData;
            };
        }),
    );

    warnAboutReservedNames(form);

    // A remembered form can start with other values than its defaults.
    const defaults = shallowRef(form.isDirty ? copyData(resolvedData) : copyData(form.data()));

    const { defaults: setDefaults, reset, submit } = form;

    form.defaults = (...change) => {
        setDefaults.apply(form, change);

        defaults.value = change[0] === undefined ? copyData(form.data()) : changeDefaults(defaults.value, ...change);
        defaultsCalled = true;

        return form;
    };

    form.reset = (...fields) => {
        resolvedData = undefined;
        reset.apply(form, fields);

        if (resolvedData) {
            defaults.value = refreshDefaults(defaults.value, resolvedData, fields);
        }

        return form;
    };

    form.submit = (...submitArgs) => {
        const sent = copyData(form.data());
        let received;

        defaultsCalled = false;

        return submit.apply(
            form,
            addSuccessCallbacks(submitArgs, {
                beforeSuccess: () => (received = copyData(form.data())),
                afterSuccess: () => {
                    if (!defaultsCalled) {
                        updateDefaultsAfterSuccess(sent, received);
                    }
                },
            }),
        );
    };

    function updateDefaultsAfterSuccess(sent, received) {
        const current = copyData(form.data());

        defaults.value = findDefaultsAfterSuccess({ sent, received, current });

        // Inertia does not allow new defaults for a form whose data comes from a function.
        if (!isEqual(defaults.value, current) && !hasDataFunction) {
            setDefaults.call(form, copyData(defaults.value));
        }
    }

    const dirtyFields = computed(() => findDirtyFields(form.data(), defaults.value));

    // Not enumerable, so that Inertia does not watch or remember them as a part of the form.
    Object.defineProperties(form, {
        dirtyFields: { get: () => dirtyFields.value, configurable: true },
        hasDirty: { value: (...fields) => hasDirty(form.data(), defaults.value, fields), configurable: true },
        getDirty: { value: (data = form.data()) => pickDirty(data, defaults.value), configurable: true },
    });

    return form;
}

function warnAboutReservedNames(form) {
    const conflicts = addedNames.filter((name) => name in form);

    if (conflicts.length > 0) {
        console.error(
            `[inertia-dirty-fields] The form has fields named ${conflicts.join(', ')}. ` +
                'These names are used by the package. Please rename the fields.',
        );
    }
}
