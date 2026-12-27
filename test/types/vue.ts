import { useForm } from 'inertia-dirty-fields/vue';

const form = useForm({ name: '', address: { city: '' }, tags: [] as string[] });

const isNameDirty: boolean = form.dirtyFields.name;
const changed: { name?: string } = form.getDirty();
const city: string = form.address.city;

form.hasDirty();
form.hasDirty('name', 'address.city');
form.transform(form.getDirty).patch('/users/1');
form.transform((data) => ({ ...form.getDirty(data), draft: true })).post('/users');
form.defaults('name', 'Ada').reset('name').getDirty();
form.withPrecognition('post', '/users').validate('name').dirtyFields.tags;

useForm('edit', { name: '' }).dirtyFields.name;
useForm(() => ({ name: '' })).dirtyFields.name;
useForm('post', '/users', { name: '' }).validate('name');

// @ts-expect-error The form has no such field.
form.dirtyFields.unknown;

// @ts-expect-error The form has no such field.
form.hasDirty('unknown');

// @ts-expect-error The name is used by the package.
useForm({ dirtyFields: '' });

export { changed, city, isNameDirty };
