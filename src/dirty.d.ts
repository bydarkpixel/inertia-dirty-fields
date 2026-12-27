import type { FormDataKeys } from '@inertiajs/core';

export interface DirtyFieldsProps<TForm extends object> {
    /** Says for each field of the form if its value is different from the default. */
    readonly dirtyFields: Record<keyof TForm, boolean>;

    /** Is one of these fields dirty? Nested fields work too: `address.city`. Without fields: is anything dirty? */
    hasDirty(...fields: FormDataKeys<TForm>[]): boolean;

    /** Returns only the fields that are dirty. Can be given to `transform()`: `form.transform(form.getDirty)`. */
    getDirty(data?: TForm): Partial<TForm>;
}
