import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { isEqual } from 'es-toolkit';
import { server } from './router.js';

const user = () => ({
    name: 'Ada',
    email: 'ada@example.com',
    address: { city: 'London', zip: 'N1' },
    tags: ['math'],
});

/** Everything that has to work in the same way in Vue and in React. */
export function testForm(adapter, { createForm, rememberedState }) {
    describe(adapter, () => {
        beforeEach(() => {
            server.requests.length = 0;
            server.remembered.clear();
        });

        test('a new form has no dirty fields', async () => {
            const { form } = await createForm(user());

            assert.deepEqual({ ...form.dirtyFields }, { name: false, email: false, address: false, tags: false });
            assert.equal(form.hasDirty(), false);
            assert.deepEqual(form.getDirty(), {});
        });

        test('a form without data works', async (context) => {
            const { form } = await createForm().catch(() => ({}));

            if (!form) {
                context.skip('This version of Inertia needs data');

                return;
            }

            assert.deepEqual({ ...form.dirtyFields }, {});
            assert.equal(form.hasDirty(), false);
        });

        test('a changed field is dirty until it gets its old value back', async () => {
            const context = await createForm(user());

            await context.run(() => context.set('name', 'Grace'));
            assert.equal(context.form.dirtyFields.name, true);
            assert.equal(context.form.dirtyFields.email, false);
            assert.deepEqual(context.form.getDirty(), { name: 'Grace' });

            await context.run(() => context.set('name', 'Ada'));
            assert.equal(context.form.dirtyFields.name, false);
            assert.equal(context.form.isDirty, false);
        });

        test('hasDirty() checks some fields, also nested ones', async () => {
            const context = await createForm(user());

            await context.run(() => context.set('address.city', 'Paris'));

            const { form } = context;

            assert.equal(form.hasDirty(), true);
            assert.equal(form.hasDirty('address'), true);
            assert.equal(form.hasDirty('address.city'), true);
            assert.equal(form.hasDirty('address.zip'), false);
            assert.equal(form.hasDirty('name', 'email'), false);
            assert.equal(form.hasDirty('name', 'address.city'), true);
        });

        test('getDirty() returns a nested field as a whole', async () => {
            const context = await createForm(user());

            await context.run(() => context.set('address.city', 'Paris'));

            assert.deepEqual(context.form.getDirty(), { address: { city: 'Paris', zip: 'N1' } });
        });

        test('arrays, dates and files are compared by value', async () => {
            const birthday = new Date('2020-01-01');
            const context = await createForm({ tags: ['a'], birthday, photo: null });

            await context.run(() => context.set('birthday', new Date('2020-01-01')));
            await context.run(() => context.set('tags', ['a']));
            assert.equal(context.form.hasDirty(), false);

            await context.run(() => context.set('birthday', new Date('2021-01-01')));
            await context.run(() => context.set('tags', ['a', 'b']));
            await context.run(() => context.set('photo', new File(['x'], 'x.png')));
            assert.deepEqual({ ...context.form.dirtyFields }, { tags: true, birthday: true, photo: true });
        });

        test('reset() cleans all or some fields', async () => {
            const context = await createForm(user());

            await context.run(() => context.set('name', 'Grace'));
            await context.run(() => context.set('email', 'grace@example.com'));
            await context.run(() => context.form.reset('name'));
            assert.deepEqual(context.form.getDirty(), { email: 'grace@example.com' });

            await context.run(() => context.form.reset());
            assert.equal(context.form.hasDirty(), false);
        });

        test('new defaults change what is dirty', async () => {
            const context = await createForm(user());

            await context.run(() => context.setDefaults('name', 'Grace'));
            assert.equal(context.form.dirtyFields.name, true);

            await context.run(() => context.setDefaults({ name: 'Ada', email: 'new@example.com' }));
            assert.deepEqual(context.form.getDirty(), { email: 'ada@example.com' });

            await context.run(() => context.setDefaults('address.zip', 'E1'));
            assert.equal(context.form.hasDirty('address.zip'), true);
            assert.equal(context.form.hasDirty('address.city'), false);

            await context.run(() => context.setDefaults());
            assert.equal(context.form.hasDirty(), false);
        });

        test('sends only the changed fields', async () => {
            const context = await createForm(user());

            await context.run(() => context.set('name', 'Grace'));
            await context.run(() => {
                context.form.transform(context.form.getDirty);
                context.form.patch('/users/1');
            });

            assert.equal(server.last.method, 'patch');
            assert.equal(server.last.url, '/users/1');
            assert.deepEqual({ ...server.last.data }, { name: 'Grace' });
        });

        test('sends a change that was made right before the submit', async (testContext) => {
            const context = await createForm(user());
            let received;

            context.form.transform((data) => {
                received = data;

                return { ...context.form.getDirty(data), draft: true };
            });
            await context.run(() => {
                context.set('email', 'new@example.com');
                context.form.put('/users/1');
            });

            if (received.email === user().email) {
                testContext.skip('This version of Inertia itself sends the data of the last render');

                return;
            }

            assert.deepEqual({ ...server.last.data }, { email: 'new@example.com', draft: true });
        });

        test('nothing is dirty after a successful request, also for the next one', async () => {
            const context = await createForm(user());

            await context.run(() => context.form.transform(context.form.getDirty));
            await context.run(() => context.set('name', 'Grace'));
            await context.run(() => context.form.patch('/users/1'));
            await context.run(() => server.succeed());
            assert.equal(context.form.hasDirty(), false);
            assert.equal(context.form.isDirty, false);
            assert.equal(context.form.wasSuccessful, true);

            await context.run(() => context.set('email', 'grace@example.com'));
            await context.run(() => context.form.patch('/users/1'));
            assert.deepEqual({ ...server.last.data }, { email: 'grace@example.com' });
        });

        describe('an edit made while the request is running', () => {
            async function editDuringRequest(options) {
                const context = await createForm(user());

                await context.run(() => context.set('name', 'Grace'));
                await context.run(() => context.form.patch('/users/1', options?.(context)));
                await context.run(() => context.set('name', 'Grace Hopper'));
                await context.run(() => context.set('address.city', 'Paris'));
                await context.run(() => server.succeed());

                return context;
            }

            test('stays dirty and is sent the next time', async () => {
                const context = await editDuringRequest();

                assert.equal(context.data().name, 'Grace Hopper');
                assert.deepEqual(context.form.getDirty(), {
                    name: 'Grace Hopper',
                    address: { city: 'Paris', zip: 'N1' },
                });
                assert.equal(context.form.isDirty, true);

                await context.run(() => context.form.transform(context.form.getDirty));
                await context.run(() => context.form.patch('/users/1'));
                assert.deepEqual(Object.keys(server.last.data), ['name', 'address']);

                await context.run(() => server.succeed());
                assert.equal(context.form.hasDirty(), false);
                assert.equal(context.form.isDirty, false);
            });

            test('is compared with the saved value, also by reset()', async () => {
                const context = await editDuringRequest();

                await context.run(() => context.form.reset());
                assert.equal(context.data().name, 'Grace');
                assert.equal(context.data().address.city, 'London');
                assert.equal(context.form.hasDirty(), false);
            });

            test('is gone after reset() in onSuccess', async () => {
                const context = await editDuringRequest((form) => ({ onSuccess: () => form.form.reset() }));

                assert.equal(context.data().name, 'Ada');
                assert.equal(context.form.hasDirty(), false);
                assert.equal(context.form.isDirty, false);
            });

            test('gives way to defaults set in onSuccess', async () => {
                const context = await editDuringRequest((form) => ({
                    onSuccess: () => form.setDefaults('email', 'new@example.com'),
                }));

                assert.deepEqual(Object.keys(context.form.getDirty()), ['name', 'email', 'address']);
                await context.run(() => context.form.reset('name'));
                assert.equal(context.data().name, 'Ada');
            });

            test('stays dirty when the data comes from a function', async () => {
                const context = await createForm(() => user());

                await context.run(() => context.form.patch('/users/1'));
                await context.run(() => context.set('name', 'Grace'));
                await context.run(() => server.succeed());

                assert.deepEqual(context.form.getDirty(), { name: 'Grace' });
            });
        });

        test('a file is clean after a successful request, another file is dirty', async () => {
            const context = await createForm({ photo: null, files: [] });
            const photo = new File(['x'], 'x.png');

            await context.run(() => context.set('photo', photo));
            await context.run(() => context.set('files', [photo]));
            await context.run(() => context.form.post('/photos'));
            await context.run(() => server.succeed());
            assert.equal(context.form.hasDirty(), false);

            await context.run(() => context.set('photo', new File(['y'], 'x.png')));
            assert.equal(context.form.hasDirty('photo'), true);
        });

        test('fields stay dirty after a failed request', async () => {
            const context = await createForm(user());

            await context.run(() => context.set('name', ''));
            await context.run(() => context.form.post('/users'));
            await context.run(() => server.fail({ name: 'Required' }));

            assert.deepEqual(context.form.getDirty(), { name: '' });
            assert.equal(context.form.errors.name, 'Required');
        });

        test('onSuccess is called, awaited and can set own defaults', async () => {
            const context = await createForm(user());
            const calls = [];

            await context.run(() => context.set('name', 'Grace'));
            await context.run(() =>
                context.form.post('/users', {
                    preserveScroll: true,
                    onSuccess: async (page) => {
                        await Promise.resolve();
                        calls.push(page);
                        context.setDefaults('email', 'other@example.com');
                    },
                }),
            );
            assert.equal(server.last.options.preserveScroll, true);
            await context.run(() => server.succeed());

            assert.deepEqual(calls, [{ props: {} }]);
            assert.deepEqual(context.form.getDirty(), { name: 'Grace', email: 'ada@example.com' });
            assert.equal(context.form.isDirty, true);
        });

        test('reset() in onSuccess leaves an empty, clean form', async () => {
            const context = await createForm(user());

            await context.run(() => context.set('name', 'Grace'));
            await context.run(() => context.form.post('/users', { onSuccess: () => context.form.reset() }));
            await context.run(() => server.succeed());

            assert.equal(context.data().name, 'Ada');
            assert.equal(context.form.hasDirty(), false);
        });

        for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
            test(`${method}() cleans the form`, async () => {
                const context = await createForm(user());

                await context.run(() => context.set('name', 'Grace'));
                await context.run(() => context.form[method]('/users'));
                await context.run(() => server.succeed());

                assert.equal(server.last.method, method);
                assert.equal(context.form.hasDirty(), false);
            });
        }

        test('all forms of submit() work', async () => {
            const context = await createForm('post', '/users', user());
            const endpoint = { method: 'put', url: '/users/1' };
            const options = { preserveState: true };

            for (const [args, method, hasOptions] of [
                [['patch', '/users/2'], 'patch', false],
                [['patch', '/users/2', options], 'patch', true],
                [[endpoint], 'put', false],
                [[endpoint, options], 'put', true],
                [[], 'post', false],
                [[options], 'post', true],
            ]) {
                await context.run(() => context.set('name', `${context.data().name}!`));
                await context.run(() => context.form.submit(...args));
                assert.equal(server.last.method, method);
                assert.equal(server.last.options.preserveState, hasOptions || undefined);
                assert.equal(context.form.hasDirty(), true);

                await context.run(() => server.succeed());
                assert.equal(context.form.hasDirty(), false);
            }
        });

        test('chained methods return the same extended form', async () => {
            const context = await createForm(user());

            await context.run(() => {
                const { form } = context;

                for (const chained of [
                    form.withPrecognition('post', '/users'),
                    form.dontRemember?.('name') ?? form,
                    form.optimistic?.(() => ({})) ?? form,
                ]) {
                    assert.equal(typeof chained.getDirty, 'function');
                    assert.equal(chained.dirtyFields.name, false);
                }
            });
        });

        test('a remembered form compares with its defaults like Inertia', async () => {
            const { key, value } = rememberedState({ ...user(), name: 'Grace' });

            server.remembered.set(key, value);

            const context = await createForm('edit', user());

            await context.run(() => {});
            assert.equal(context.data().name, 'Grace');
            assert.equal(context.form.dirtyFields.name, context.form.isDirty);
            await assertSameDefaults(context);
        });

        test('data can come from a function, also when reset() reads it again', async () => {
            let name = 'Ada';
            const context = await createForm(() => ({ name, email: 'ada@example.com' }));

            await context.run(() => context.set('email', 'x'));
            assert.deepEqual(context.form.getDirty(), { email: 'x' });

            name = 'Grace';
            await context.run(() => context.form.reset('name'));
            assert.deepEqual(context.form.getDirty(), { email: 'x' });
            await assertSameDefaults(context, 'email');

            await context.run(() => context.form.resetAndClearErrors());
            assert.equal(context.form.hasDirty(), false);
            assert.equal(context.form.isDirty, false);
        });

        test('random changes: always the same answer as Inertia', async () => {
            for (let seed = 1; seed <= 60; seed++) {
                await runRandomChanges(seed, createForm);
            }
        });
    });
}

async function runRandomChanges(seed, createForm) {
    const random = createRandom(seed);
    const context = await createForm(user());
    const pick = (items) => items[Math.floor(random() * items.length)];
    const change = () =>
        pick([
            ['name', pick(['Ada', 'Grace', ''])],
            ['email', pick(['ada@example.com', null])],
            ['address.city', pick(['London', 'Paris'])],
            ['address', pick([{ city: 'London', zip: 'N1' }, { city: 'Rome' }])],
            ['tags', pick([['math'], [], ['math', 'code']])],
        ]);
    const steps = {
        set: () => context.set(...change()),
        setDefault: () => context.setDefaults(...change()),
        setDefaults: () => context.setDefaults({ name: pick(['Ada', 'Grace']), tags: ['code'] }),
        takeDefaults: () => context.setDefaults(),
        reset: () => context.form.reset(),
        resetSome: () => context.form.reset(pick(['name', 'address', 'tags', 'unknown']), 'email'),
        succeed: async () => {
            context.form.post('/users');
            await server.succeed();
        },
        succeedWithDefaults: async () => {
            context.form.post('/users', { onSuccess: () => context.setDefaults('name', 'Grace') });
            await server.succeed();
        },
        fail: async () => {
            context.form.post('/users');
            await server.fail({ name: 'Wrong' });
        },
    };
    const names = ['set', 'set', 'set', ...Object.keys(steps)];
    const log = [];

    for (let step = 0; step < 12; step++) {
        const name = pick(names);

        log.push(name);
        await context.run(steps[name]);

        const message = `seed ${seed}: ${log.join(', ')}`;

        assert.equal(context.form.hasDirty(), context.form.isDirty, message);
        assert.equal(Object.values(context.form.dirtyFields).includes(true), context.form.isDirty, message);
        assert.deepEqual(
            Object.keys(context.form.getDirty()),
            Object.keys(context.form.dirtyFields).filter((field) => context.form.dirtyFields[field]),
            message,
        );
    }

    await assertSameDefaults(context);
}

/** `reset()` shows the defaults that Inertia itself keeps. */
async function assertSameDefaults(context, ...fields) {
    const before = context.data();
    const dirtyFields = { ...context.form.dirtyFields };

    await context.run(() => context.form.reset(...fields));

    const defaults = context.data();

    for (const field of fields.length > 0 ? fields : Object.keys(before)) {
        assert.equal(dirtyFields[field], !isEqual(before[field], defaults[field]), field);
    }
}

function createRandom(seed) {
    let state = seed;

    return () => {
        state = (state * 48271) % 2147483647;

        return state / 2147483647;
    };
}
