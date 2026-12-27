import { createInertiaApp } from '@inertiajs/react';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import EditUser from './EditUser.jsx';

createInertiaApp({
    resolve: () => EditUser,
    setup({ el, App, props }) {
        createRoot(el).render(createElement(App, props));
    },
});
