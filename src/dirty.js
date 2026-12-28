import { cloneDeepWith, isEqual } from 'es-toolkit';
import { get, has, set } from 'es-toolkit/compat';

/** A copy of a file is never equal to the file itself, so files are kept as they are. */
export function copyData(data) {
    return cloneDeepWith(data, (value) => (value instanceof Blob ? value : undefined));
}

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
        return set(copyData(defaults), fieldOrFields, value);
    }

    return Object.assign(copyData(defaults), fieldOrFields);
}

/** Repeats what Inertia does on `reset()` when the form data comes from a function. */
export function refreshDefaults(defaults, freshData, fields) {
    if (fields.length === 0) {
        return copyData(freshData);
    }

    return fields
        .filter((field) => has(freshData, field))
        .reduce((refreshed, field) => set(refreshed, field, copyData(get(freshData, field))), copyData(defaults));
}

/** The data is always the last argument of `useForm()`. */
export function replaceDataArgument(args, replace) {
    return args.map((argument, index) => (index === args.length - 1 ? replace(argument) : argument));
}

/**
 * Inertia takes the current data as the new defaults after a successful request, also what was typed
 * while the request was running. The server does not have these edits, so for them the sent value is
 * the new default. A field that `onSuccess` changed again, for example with `reset()`, is not an edit.
 */
export function findDefaultsAfterSuccess({ sent, received, current }) {
    const isLaterEdit = (field) => !isEqual(received[field], sent[field]) && isEqual(current[field], received[field]);

    return Object.fromEntries(
        Object.entries(current).map(([field, value]) => [field, isLaterEdit(field) ? sent[field] : value]),
    );
}

/** Both callbacks run before Inertia updates its own defaults. */
export function addSuccessCallbacks(args, { beforeSuccess, afterSuccess }) {
    const position = findOptionsPosition(args);
    const options = args[position] ?? {};
    const newArgs = [...args];

    newArgs[position] = {
        ...options,
        onSuccess: async (page) => {
            beforeSuccess();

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
