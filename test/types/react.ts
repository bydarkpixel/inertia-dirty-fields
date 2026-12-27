import { useForm } from 'inertia-dirty-fields/react';

const form = useForm({ name: '', address: { city: '' }, tags: [] as string[] });

const isNameDirty: boolean = form.dirtyFields.name;
const changed: { name?: string } = form.getDirty();

form.hasDirty();
form.hasDirty('name', 'address.city');
form.setData('name', 'Ada');
form.transform(form.getDirty);
form.transform((data) => ({ ...form.getDirty(data), draft: true }));
form.setDefaults('name', 'Ada');
form.withPrecognition('post', '/users').validate('name');
form.dontRemember('name').dirtyFields.name;

useForm('edit', { name: '' }).dirtyFields.name;
useForm(() => ({ name: '' })).dirtyFields.name;
useForm('post', '/users', { name: '' }).validate('name');

// @ts-expect-error The form has no such field.
form.dirtyFields.unknown;

// @ts-expect-error The form has no such field.
form.hasDirty('unknown');

export { changed, isNameDirty };
