# inertia-dirty-fields

See which fields of an [Inertia.js](https://inertiajs.com) form have changed, and send only those. For Vue and React.

![A form with a "changed" mark next to the edited fields, and the data that will be sent](docs/form.png)

Inertia's `useForm()` has one flag for the whole form, `form.isDirty`. This package adds the details:

- **`form.dirtyFields`** tells you for each field if it has changed.
- **`form.hasDirty('name', 'address.city')`** checks some fields, for example one step of a long form.
- **`form.getDirty()`** returns only the changed fields, ready for a `PATCH` request.

It is the same Inertia form with three additions, so your forms keep working as before.

## Install

```sh
npm install github:bydarkpixel/inertia-dirty-fields#v0.1.1
```

You need Inertia 2.3.2 or newer (3.x works too), with Vue 3 or React 18+.

## Use

Change the import of `useForm`:

```vue
<script setup>
import { useForm } from 'inertia-dirty-fields/vue';

const props = defineProps({ user: Object });

const form = useForm({ name: props.user.name, email: props.user.email });

function save() {
    form.transform(form.getDirty).patch(`/users/${props.user.id}`);
}
</script>

<template>
    <form @submit.prevent="save">
        <label>Name <span v-if="form.dirtyFields.name">changed</span></label>
        <input v-model="form.name" />

        <label>Email <span v-if="form.dirtyFields.email">changed</span></label>
        <input v-model="form.email" />

        <button :disabled="!form.isDirty">Save</button>
    </form>
</template>
```

In React:

```jsx
import { useForm } from 'inertia-dirty-fields/react';

export default function EditUser({ user }) {
    const form = useForm({ name: user.name, email: user.email });

    function save(event) {
        event.preventDefault();
        form.transform(form.getDirty);
        form.patch(`/users/${user.id}`);
    }

    return (
        <form onSubmit={save}>
            <label>Name {form.dirtyFields.name && <span>changed</span>}</label>
            <input value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} />

            <button disabled={!form.isDirty}>Save</button>
        </form>
    );
}
```

If only the name was edited, the server gets `{ "name": "Grace Hopper" }`. In Laravel, use the `sometimes` rule for fields that may be missing:

```php
$request->user()->update($request->validate([
    'name' => ['sometimes', 'required', 'string'],
    'email' => ['sometimes', 'required', 'email'],
]));
```

### Add your own data

```js
form.transform((data) => ({ ...form.getDirty(data), draft: true }));
```

### Forms with steps

```vue
<li v-for="step in steps">
    {{ step.title }} <span v-if="form.hasDirty(...step.fields)">not saved</span>
</li>
```

## API

| Name | What it gives |
| --- | --- |
| `form.dirtyFields` | An object with `true` or `false` for each field of the form. |
| `form.hasDirty(...fields)` | `true` if one of the fields has changed. Nested names like `address.city` work. Without names it checks the whole form. |
| `form.getDirty(data?)` | An object with only the changed fields. Without `data` it uses the current values. |

A field is dirty while its value is different from the default. Type the old value again, and it is clean. `form.reset()`, `form.defaults()` (`setDefaults()` in React) and a successful request update the defaults, as in Inertia itself.

## Good to know

- `getDirty()` works with whole top-level fields. If `address.city` has changed, you get the complete `address`.
- What the user types while a save is running stays dirty after it, and `reset()` goes back to the saved values. Inertia alone counts such an edit as saved.
- If the data comes from a function (`useForm(() => ({ ... }))`), Inertia does not accept new defaults. After an edit during a save, `dirtyFields`, `hasDirty()` and `getDirty()` are still right there, but Inertia's own `isDirty` can be `false`.
- A file that stays in the form after a save can be sent again with the next change, because Inertia copies files. Empty the field with `onSuccess: () => form.reset('photo')`.
- With Precognition, `form.transform(form.getDirty)` also applies to the validation requests, so the server sees only the changed fields there.
- In Vue, do not name your own fields `dirtyFields`, `hasDirty` or `getDirty`. TypeScript and the console warn you.
- The `<Form>` component, `useHttp()` and Svelte are not supported.
- TypeScript types are included.

## Demo

```sh
git clone https://github.com/bydarkpixel/inertia-dirty-fields
cd inertia-dirty-fields && npm install && npm run demo
```

Then open `http://127.0.0.1:4174/vue` or `/react`.

## Help

Questions and bugs: [open an issue](https://github.com/bydarkpixel/inertia-dirty-fields/issues). If you want somebody to set this up for you, write to [DarkPixel](https://dark-pixel.com).

## License

MIT. This is an independent add-on, not made by the Inertia.js team.
