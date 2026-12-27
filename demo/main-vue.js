import { createInertiaApp } from '@inertiajs/vue3';
import { createApp, h } from 'vue';
import EditUser from './EditUser.vue';

createInertiaApp({
    resolve: () => EditUser,
    setup({ el, App, props, plugin }) {
        createApp({ render: () => h(App, props) })
            .use(plugin)
            .mount(el);
    },
});
