import { useForm as useInertiaForm } from '@inertiajs/vue3';
import { cloneDeep } from 'es-toolkit';
import { computed, shallowRef } from 'vue';
import {
    addSuccessCallback,
    changeDefaults,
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

    const form = useInertiaForm(
        ...replaceDataArgument(args, (data) => {
            if (typeof data !== 'function') {
                resolvedData = cloneDeep(data);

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
    const defaults = shallowRef(form.isDirty ? cloneDeep(resolvedData) : cloneDeep(form.data()));

    const { defaults: setDefaults, reset, submit } = form;

    form.defaults = (...change) => {
        setDefaults.apply(form, change);

        defaults.value = change[0] === undefined ? cloneDeep(form.data()) : changeDefaults(defaults.value, ...change);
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
        defaultsCalled = false;

        return submit.apply(
            form,
            addSuccessCallback(submitArgs, () => {
                if (!defaultsCalled) {
                    defaults.value = cloneDeep(form.data());
                }
            }),
        );
    };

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
