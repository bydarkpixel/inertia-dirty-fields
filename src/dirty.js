import { cloneDeep, isEqual } from 'es-toolkit';
import { get, has, set } from 'es-toolkit/compat';

export function findDirtyFields(data, defaults) {
    const fields = Object.keys({ ...defaults, ...data });

    return Object.fromEntries(fields.map((field) => [field, !isEqual(data[field], defaults[field])]));
}

export function pickDirty(data, defaults) {
    const dirtyFields = findDirtyFields(data, defaults);

    return Object.fromEntries(Object.entries(data).filter(([field]) => dirtyFields[field]));
}

export function hasDirty(data, defaults, fields) {
    if (fields.length === 0) {
        return !isEqual(data, defaults);
    }

    return fields.some((field) => !isEqual(get(data, field), get(defaults, field)));
}

/** Repeats what Inertia does for `defaults(field, value)` and `defaults(fields)`. */
export function changeDefaults(defaults, fieldOrFields, value) {
    if (typeof fieldOrFields === 'string') {
        return set(cloneDeep(defaults), fieldOrFields, value);
    }

    return Object.assign(cloneDeep(defaults), fieldOrFields);
}

/** Repeats what Inertia does on `reset()` when the form data comes from a function. */
export function refreshDefaults(defaults, freshData, fields) {
    if (fields.length === 0) {
        return cloneDeep(freshData);
    }

    return fields
        .filter((field) => has(freshData, field))
        .reduce((refreshed, field) => set(refreshed, field, cloneDeep(get(freshData, field))), cloneDeep(defaults));
}

/** The data is always the last argument of `useForm()`. */
export function replaceDataArgument(args, replace) {
    return args.map((argument, index) => (index === args.length - 1 ? replace(argument) : argument));
}

/**
 * Inertia takes the current data as the new defaults after a successful request, unless the
 * defaults were set by hand in the meantime. `afterSuccess` runs at that same moment.
 */
export function addSuccessCallback(args, afterSuccess) {
    const position = findOptionsPosition(args);
    const options = args[position] ?? {};
    const newArgs = [...args];

    newArgs[position] = {
        ...options,
        onSuccess: async (page) => {
            const result = await options.onSuccess?.(page);

            afterSuccess();

            return result;
        },
    };

    return newArgs;
}

/** `submit(method, url, options)`, `submit({ method, url }, options)` or `submit(options)`. */
function findOptionsPosition([first]) {
    if (typeof first === 'string') {
        return 2;
    }

    return first && 'url' in first && 'method' in first ? 1 : 0;
}
