import { useForm } from '../src/react.js';

function Changed({ when }) {
    return when && <span className="changed"> changed</span>;
}

export default function EditUser({ user, received }) {
    const form = useForm({ ...user });

    function save(event) {
        event.preventDefault();
        form.transform(form.getDirty);
        form.patch('/react');
    }

    function field(name) {
        return {
            name,
            value: name.split('.').reduce((value, key) => value[key], form.data),
            onChange: (event) => form.setData(name, event.target.value),
        };
    }

    return (
        <>
            <h1>Edit user</h1>
            <form onSubmit={save}>
                <fieldset>
                    <legend>
                        Profile
                        <Changed when={form.hasDirty('name', 'email')} />
                    </legend>
                    <label>
                        Name
                        <Changed when={form.dirtyFields.name} />
                        <input {...field('name')} />
                    </label>
                    {form.errors.name && <span className="error">{form.errors.name}</span>}
                    <label>
                        Email
                        <Changed when={form.dirtyFields.email} />
                        <input {...field('email')} />
                    </label>
                </fieldset>
                <fieldset>
                    <legend>
                        Address
                        <Changed when={form.hasDirty('address')} />
                    </legend>
                    <label>
                        City
                        <Changed when={form.hasDirty('address.city')} />
                        <input {...field('address.city')} />
                    </label>
                    <label>
                        Postcode
                        <Changed when={form.hasDirty('address.zip')} />
                        <input {...field('address.zip')} />
                    </label>
                </fieldset>
                <button disabled={!form.hasDirty() || form.processing}>Save</button>
                <button type="button" onClick={() => form.reset()}>
                    Reset
                </button>
            </form>
            <p>Will be sent:</p>
            <pre id="dirty">{JSON.stringify(form.getDirty())}</pre>
            <p>The server got last time:</p>
            <pre id="received">{JSON.stringify(received)}</pre>
        </>
    );
}
